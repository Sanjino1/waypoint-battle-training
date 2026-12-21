const TILE = 65536;
const TURN = 4096;

let map, rules, objectives, fields, assignments;

function indexOf(x, y) {
  return Math.floor(y / TILE) * map.width + Math.floor(x / TILE);
}

function neighbors(i) {
  const x = i % map.width;
  const y = Math.floor(i / map.width);
  const result = [];
  if (x > 0) result.push(i - 1);
  if (x + 1 < map.width) result.push(i + 1);
  if (y > 0) result.push(i - map.width);
  if (y + 1 < map.height) result.push(i + map.width);
  return result;
}

function center(i) {
  return [(i % map.width + 0.5) * TILE, (Math.floor(i / map.width) + 0.5) * TILE];
}

function fieldFor(point) {
  const distance = new Int16Array(map.terrain.length).fill(-1);
  const queue = [];
  const passable = i => rules.terrainSpeed[map.terrain[i]] > 0;
  const radius = point.radius * 0.8;
  const minX = Math.max(0, Math.floor((point.x - radius) / TILE));
  const minY = Math.max(0, Math.floor((point.y - radius) / TILE));
  const maxX = Math.min(map.width - 1, Math.floor((point.x + radius) / TILE));
  const maxY = Math.min(map.height - 1, Math.floor((point.y + radius) / TILE));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const i = y * map.width + x;
      const [cx, cy] = center(i);
      if (!passable(i) || Math.hypot(cx - point.x, cy - point.y) > radius) continue;
      distance[i] = 0;
      queue.push(i);
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    for (const adjacent of neighbors(i)) {
      if (distance[adjacent] !== -1 || !passable(adjacent)) continue;
      distance[adjacent] = distance[i] + 1;
      queue.push(adjacent);
    }
  }
  return distance;
}

function steerToward(unit, x, y) {
  const dx = x - unit.x;
  const dy = y - unit.y;
  const distance = Math.hypot(dx, dy);
  if (distance < TILE / 8) return { id: unit.id, throttle: 0 };

  const angle = Math.atan2(dy, dx) * TURN / (2 * Math.PI);
  const delta = ((Math.round(angle) - unit.heading + TURN / 2) & (TURN - 1)) - TURN / 2;
  const steer = Math.max(-TILE, Math.min(TILE, Math.round(delta * TILE / rules.units[unit.kind].turnRate)));
  const alignment = Math.max(0, 1 - Math.abs(delta) / 500);
  const throttle = Math.round(TILE * alignment * Math.min(1, distance / TILE));
  return { id: unit.id, steer, throttle };
}

globalThis.controller = {
  draft() {
    return ["apc", "apc", "drone", "drone", "drone"];
  },

  hello(h) {
    ({ map, rules, objectives } = h);
    fields = objectives.map(fieldFor);
    assignments = new Map();
    const allocated = objectives.map(() => 0);
    for (const unit of h.units) {
      const tile = indexOf(unit.x, unit.y);
      let best = -Infinity;
      for (let i = 0; i < objectives.length; i++) {
        const point = objectives[i];
        const steps = unit.kind === "drone"
          ? Math.hypot(unit.x - point.x, unit.y - point.y) / TILE
          : fields[i][tile];
        if (steps < 0) continue;
        const score = point.weight / ((16 + steps) * (1 + 2 * allocated[i]));
        if (score <= best) continue;
        best = score;
        assignments.set(unit.id, i);
      }
      if (assignments.has(unit.id)) allocated[assignments.get(unit.id)]++;
    }
  },

  tick(observation) {
    const orders = [];
    if (!observation.canMove) return { units: orders };
    for (const unit of observation.units) {
      if (!unit.alive || !assignments.has(unit.id)) continue;
      const i = assignments.get(unit.id);
      const point = objectives[i];
      if (Math.hypot(unit.x - point.x, unit.y - point.y) < point.radius * 0.75) {
        orders.push({ id: unit.id, throttle: 0 });
        continue;
      }
      if (unit.kind === "drone") {
        orders.push(steerToward(unit, point.x, point.y));
        continue;
      }

      const tile = indexOf(unit.x, unit.y);
      const field = fields[i];
      let next = tile;
      for (const adjacent of neighbors(tile)) {
        if (field[adjacent] >= 0 && (field[next] < 0 || field[adjacent] < field[next])) {
          next = adjacent;
        }
      }
      orders.push(steerToward(unit, ...center(next)));
    }
    return { units: orders };
  },
};
