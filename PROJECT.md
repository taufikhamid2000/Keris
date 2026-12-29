# Project brief

Keris is an original game about a 26-year-old man in 2026 who inherits a family keris and lives as his ancestors in Melaka in 1511. Keris Lab is a small independent experiment to test whether the waterfront feels worth exploring and can run well on accessible hardware. The current build includes a walkable environment and an optional timed opening called The Third Shot.

## What to preserve

- A first view with an active market on the left and a ship and sunlit water on the right. The user liked the existing visual direction. Golden hour, daylight, the three viewpoints and the open exploration loop all matter.
- A portable offline build for a solo developer using a Windows Steam Deck OLED with an external display, keyboard and mouse. Keep touch and gamepad support usable. The project currently needs no paid service or external asset download at runtime.
- A separate codebase. The existing game and map remain independent. The prototype uses original, stylised visual interpretations of maritime Southeast Asia. Accuracy of individual buildings, clothing and ships is unverified.

## KIV

- **Optional day and night cycle for 1511.** Revisit later. A full day would take 48 real minutes at normal speed. Let players adjust the speed or freeze time and use the existing five lighting periods. Keep manual rest and sleep. Leave NPC routines and other gameplay systems unchanged in the first pass.

- **Expand modern Melaka in 2026.** Keep the first-person view. All four phases are on hold.
  1. Open the study door and let Aiman explore the rest of Tok’s house.
  2. Extend the walk to the porch, front yard and neighbouring houses.
  3. Add modern Melaka streets and shops.
  4. Let players visit the same landmarks in 2026 and 1511 to see how they changed over 515 years.

## Longer-term ideas

The opening tests personal choices under Portuguese bombardment while preserving the historical outcome. Its sister, sampan and orders are fictional. A compact, replayable infiltration is a candidate for commercial validation. Character identity, mission design, engine choice for a commercial release and production scope remain open. Treat ideas as proposals until selected.

## Source map

| File under src | Responsibility |
| --- | --- |
| main.js | Input, camera, walkable areas, scene setup and frame loop |
| craft.js | Seeded random numbers, procedural materials and geometry batching |
| town.js, market.js | Quay, buildings, piers and market goods |
| boats.js, grove.js | Fleet and vegetation |
| life.js, crowd.js, lamps.js | People, birds, reactions and lamps |
| volley.js, mission.js | Shot timing, objectives, story branches and interface |
| raid-props.js, raid-fx.js | Keris, sampan, gunship, water, smoke, debris and flames |
| light.js | Sky, water, shadows, reflection, postprocessing and render size |
| performance.js | Frame timing and automatic or fixed render scale |
| sound.js | Web Audio ambience, steps and volley cues |
| shell.html | Interface and in-game controls |
