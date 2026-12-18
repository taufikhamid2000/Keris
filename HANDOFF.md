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

## Active design pass · 18 December

Start from b336f61. Improve inland scenery and the travelling character, then chart the full navigable coast and check the interface across keyboard, touch and controller. Verify the opening view and new locations with real renders. Run npm test and check both languages.

## Latest handoff

Claude led a polish batch, approved by the owner, on `claude/batch-polish`, then merged it to main:
- sound captions (`src/captions.js`, C to toggle, remembered);
- endings found on the ending card (`src/endings.js`, localStorage `keris.endings`);
- larger wreckage with reed-mat panels, faster-clearing third-shot spray, and an impact caption that says hit or miss;
- particle budgets of 60% at Balanced and 38% at Low (`effects.setDetail`, set from `mission.quality(scale)`);
- A/B and V/R on the ending card, with larger touch buttons.

`npm test` passes with 41 Node tests and the Chromium smoke test. Unchecked: sound by ear, the GPU benefit of the particle budgets on real hardware, and any physical phone, controller or Deck.

Since then, Claude added a small terrain west of the market (`src/land.js`), with the istana, a mosque, a river and a bridge. See PROGRESS.md.

## Next useful check

Play the opening once without instructions. Observe when the player notices the signal, where they turn for the orders, whether they understand the last shot and whether they choose to replay. Use that feedback before expanding the story.

For the Windows Steam Deck OLED, press P for frame times and G to compare Auto, High, Balanced and Low. Compare the calm market, splash and burning pier at the same display resolution. Note the power mode and browser. No physical device data is available yet. The measurements stay on the device.
