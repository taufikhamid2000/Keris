# Progress

## Playable marketplace · b5b8989 · market-baseline

- The first original standalone build is preserved. Its generated HTML matched the original download byte for byte before the performance changes.
- Walkable market loop with three piers, two side passages, a back street, wooden houses and stalls. The bay has animated water, sails, boats, moving foliage, birds and stylised people.
- First-person exploration, flight, three view presets, daylight and golden hour. Keyboard, mouse, touchscreen and standard gamepad code. Generated Web Audio starts after a user gesture.

## Performance and instrumentation · 0b714bd

- Added a local frame-rate readout, fixed and adaptive quality choices, and stationary reflection reuse. The opening composition is unchanged.
- Passed `npm test` in the Linux Cloud workspace. Three timing tests covered warmup, frame statistics, adaptation, reset and manual modes. The Chromium test reached nine locations, rejected a shop and open water, and checked movement, fly mode, camera changes, UI, lighting, audio toggle and render scale. It saw no console errors or external requests.
- Also exercised the live animation loop with keyboard events and a touch-sized viewport. Reviewed the 1280 × 800 market view. These checks use Chromium and software WebGL.
- Physical Deck performance, touch feel, gamepad mapping and audio quality on the user's devices are unverified.

## Transfer

The lab checkout tracks `taufikhamid2000/Keris` on `main`. Fast-forwarded to `f23d1a4` and passed `npm test`, including all nine route checks. The rebuilt HTML matched the pre-sync file byte for byte. The original game remains on `old`. Verified that the remote `market-baseline` tag and branch both point to `b5b8989`.

## Open work

- Measure frame times on the target hardware before adjusting the performance thresholds.
- Future gameplay options include an opening under bombardment, third-person movement, stealth, NPC interactions and one compact mission. Story and production decisions are still open. None of those systems are implemented in this build.
- Historical review is pending.
