# Low quality phone benchmark

Owner playtest only. Use the same phone, browser, orientation, save and time of day on both commits.
Disable power saving and let the device cool between runs. Open the game with `?quality=low`,
enter Melaka and wait for models to settle. Run scripts/mobile-benchmark.js in the phone's remote
browser console once per sample. It collects 30 seconds without modifying the game.

1. Stand still facing the busiest part of the market.
2. In a separate run, walk the same route from the market toward the waterfront.

Repeat each three times. Record the median FPS, 95th percentile frame interval (ms), frames over
50 ms and final draw calls for each route with the device, pixel ratio and commit. The initial Low
target is 30 FPS. Investigate worse frame intervals even if average FPS holds. These are browser
animation frame timings, not GPU timings. Repeat interrupted runs. No device baseline recorded yet.
