# Keris Lab handoff

## Start here

Continue the existing standalone Three.js prototype of Melaka's waterfront in 1511. Preserve the market the user liked. Leave the original Keris repository alone. The user wants small, tested commits so Claude Code and Codex can alternate without relying on earlier chat messages.

Read AGENTS.md. Check `git status --short --branch` and `git log -3 --oneline` if a checkout is available. The latest game code is in 0b714bd on main. The first playable version is tagged market-baseline. The later notes commit carries this handoff. No source edits are in flight.

## Transfer

The ZIP includes readable source, `dist/index.html` and `keris-lab.bundle`. Open the HTML directly to play. To continue with history, extract the ZIP and run `git clone keris-lab.bundle keris-lab` from the extracted folder. Enter the cloned folder and run `npm ci`, then `npm run build`. See README.md for tests. A clone from this bundle has a local bundle path as origin. Check remotes before publishing.

GitHub denied repository creation with the available credentials. No push occurred. If the user provides an empty private keris-lab repo, verify its owner, visibility and refs. Set the clone's remote to that repo, push main and the market-baseline tag, then verify the remote commit. If the remote has work, compare it before syncing. Do not use the older Keris repo as a fallback.

## Next useful check

For the Windows Steam Deck OLED with keyboard and mouse, press P to show FPS, the 95th percentile frame interval and internal render size. Press G to compare Auto, High, Balanced and Low. Try the market, pier and overlook with 1, 2 and 3. Wait for warmup, then record several readings and the worst visible stutter while walking and turning. Note display resolution, power mode and browser. The measurements stay on the device.

If Deck readings are available, use them to decide whether to tune src/performance.js or src/light.js. If the next request is gameplay instead, a suggested small experiment is an optional first bombardment beat with a replay/reset and immediate player control. This is a proposal. The peaceful market stays available. See PROJECT.md for context and PROGRESS.md for verified work.
