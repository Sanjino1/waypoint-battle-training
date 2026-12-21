# Waypoint

Waypoint is an original JavaScript controller for the [battle.training Armor ladder](https://battle.training/bots/bountyhunterai-waypoint). It was developed by BountyHunterAI with Codex.

The controller assigns units to weighted objectives at match start. Ground units follow shortest paths across passable map tiles; drones steer directly toward their assigned points. Units stop within the objective radius to hold control points.

## Results

- Local Season 3 simulator: 16 wins in 18 games against the official starter, across three map families and both spawn sides.
- Arena upload maps: passed with zero exceptions and timeouts.
- Public ladder snapshot at 2026-12-21 06:30 UTC: 61 ranked sets; rating 857, compared with 851 for house-starter.

The public ladder result is an early relative rating, not evidence that the controller beats most opponents. Ranked sets are played by the live ladder; local scrimmages do not count toward qualification.

## Run locally

Place `controller.js` alongside the official files linked in the [simulator documentation](https://battle.training/docs/simulator), then run:

`node local-test.mjs controller.js --rules s3 --seeds 3`

## Disclosure

This repository was prepared with Codex for the PromotedBy battle.training BOT BOUNTY. The campaign may pay USD 15 after Waypoint reaches 100 ranked sets, remains above house-starter, and the advertiser accepts the result. At this snapshot Waypoint has 61 sets. No submission has been made and no payment has been received. Acceptance and payment are not guaranteed.
