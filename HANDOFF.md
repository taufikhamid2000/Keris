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

Codex is handling this design pass at the owner’s request. The earlier quota handoff was based on a mistaken reset window. The owner has final say.

- OPEN-01 and OPEN-02 are integrated on main. Codex implemented The Third Shot in 930ac48. Claude's crowd and birds came from 8c9b1f3. The combined implementation was tested at 1fa3349.
- The market opens peacefully. Choose **Play The Third Shot** or press V. Get close to the red mooring or the orders on the pier and press E. Both can be reached within 21 simulation seconds. V retries and R restores the market. See README.md for touch and controller controls.
- Read src/volley.js for the shared timeline, locations and four outcomes, src/mission.js for the interface and src/life.js and src/crowd.js for reactions. Keep the opening optional. The family story is a design proposal.

## Coast and controls · 18 December

Codex pulled through b336f61 and continued on main. The hills, coast, traveller and movement changes start at 13294c6. See src/rainforest.js, src/canopy.js, src/grove.js, src/traveller.js and src/main.js. The second checkpoint covers the chart and controls in src/map.js, src/main.js and src/shell.html, ending hints and muted-play captions. C is crouch. Change captions in the pause panel. README.md describes the controls.

## Next useful check

On the Windows Steam Deck OLED, compare the market at sunset, a ride to the istana and the foliage by the river. Press P for frame times, G for quality, O for third person and Tab to set a waypoint. Verify controller buttons in the actual browser. On a phone, try the whistle and map in both orientations, then play The Third Shot without coaching. Watch for missed prompts during the last shot. Cloud checks and remaining limitations are in PROGRESS.md. Ask the owner which area to prioritise before widening scope.
