# Project brief

Keris is an original historical stealth game concept set in Melaka in 1511. Keris Lab is a small independent experiment to test whether the waterfront feels worth exploring and can run well on accessible hardware. The current build is a walkable environment.

## What to preserve

- A first view with an active market on the left and a ship and sunlit water on the right. The user liked the existing visual direction. Golden hour, daylight, the three viewpoints and the open exploration loop all matter.
- A portable offline build for a solo developer using a Windows Steam Deck OLED with an external display, keyboard and mouse. Keep touch and gamepad support usable. The project currently needs no paid service or external asset download at runtime.
- A separate codebase. The existing game and map remain independent. The prototype uses original, stylised visual interpretations of maritime Southeast Asia. Accuracy of individual buildings, clothing and ships is unverified.

## Longer-term ideas

The user is interested in an opening bombardment by the Portuguese fleet and in choices that affect the player's personal story while preserving the historical outcome. A compact, replayable infiltration is a candidate for commercial validation. Character identity, mission design, engine choice for a commercial release and production scope remain open. Treat ideas as proposals until selected.

## Source map

| File under src | Responsibility |
| --- | --- |
| main.js | Input, camera, walkable areas, scene setup and frame loop |
| craft.js | Seeded random numbers, procedural materials and geometry batching |
| town.js, market.js | Quay, buildings, piers and market goods |
| boats.js, grove.js | Fleet and vegetation |
| life.js, lamps.js | People, birds, lamps and movement |
| light.js | Sky, water, shadows, reflection, postprocessing and render size |
| performance.js | Frame timing and automatic or fixed render scale |
| sound.js | Web Audio ambience and steps |
| shell.html | Interface and in-game controls |
