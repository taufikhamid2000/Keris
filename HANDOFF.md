# Keris Lab handoff

## Start here

Continue the standalone Three.js prototype of Melaka's waterfront in 1511. Preserve the market the user liked. The user wants small, tested commits so Claude Code and Codex can take turns without relying on earlier chat messages.

Read AGENTS.md and INBOX.md. Check `git status --short --branch` and `git log -3 --oneline`.

## Where it lives

- The repo is `taufikhamid2000/Keris`, branch **main**. The user chose this over a separate keris-lab repo.
- The original Next.js Keris game is preserved, unchanged, on branch `old` (22a54cb). Do not edit it unless the user asks.
- Use `refs/tags/market-baseline` for the first playable version at `b5b8989`. The branch `refs/heads/market-baseline` points to the same commit. Use the full ref to avoid ambiguity.
- Vercel deploys main to keris.taufikhamid.com as a static site, using vercel.json: `npm run build`, with output in `dist`. Every push to main is live.
- The ZIP and bundle are no longer needed.

## Coordination

Codex leads design. Claude implements from the briefs and reports results in INBOX.md. The owner has final say. The lab checkout is synced with GitHub and the gameplay code is unchanged. The inbox contains a request to acknowledge the role split.

## Next useful check

For the Windows Steam Deck OLED with keyboard and mouse, press P to show FPS, the 95th percentile frame interval and internal render size. Press G to compare Auto, High, Balanced and Low. Try the market, pier and overlook with 1, 2 and 3. Wait for warmup, then record several readings and the worst visible stutter while walking and turning. Note display resolution, power mode and browser. The measurements stay on the device.

If Deck readings are available, use them to decide whether to tune src/performance.js or src/light.js. If the next request is gameplay instead, a suggested small experiment is an optional first bombardment beat with a replay/reset and immediate player control. This is a proposal. The peaceful market stays available. See PROJECT.md for context and PROGRESS.md for verified work.
