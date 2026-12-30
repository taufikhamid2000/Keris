# Keris repository audit 01

**Fixed on 30 December 2026:** defects 1 and 2, both control gaps, the offline manifest and icons, and the missing saving and menus. The market reset (3), parkour test discovery and the README were fixed in the fun-list follow-up. The main-game end-to-end check and load-size review remain open.

Reviewed [main at 184a074](https://github.com/taufikhamid2000/Keris/tree/184a074) after fetching and pulling. Paths and line numbers refer to that revision. This is a report only. No game, test or dependency changes were made.

**Fix keyboard blocking and map input first.** Both affect the main game and both can be reproduced without rendering the world. The separate market also has a broken reset. Five parkour failures need investigation before the movement suite can be trusted.

## Reproduced defects

### 1. Holding L fails to block in combat · High · Main game

The prompt advertises L. The fight listener can enter combat on L, but the player's keyboard filter excludes `KeyL`. The guard checks the set of held keys and never sees it. Mouse and controller use separate paths.

- **Evidence.** `jetty/src/player.js:40–58`, `jetty/src/fight.js:255,696–705,763`. The passing test at `tests/fast/fight.test.mjs:65–82` calls `p.press('KeyL')` directly.
- **Reproduction.** In an in-memory copy of that test, replace the direct press and release with window keyboard events for keydown and keyup using code `KeyL`. In the same sparring sequence health fell to **0.896** instead of staying at **1.0**.
- **Acceptance.** Track the held key through the normal input path. Verify a held block costs stamina and protects health, keyup and blur release it, and a late block still works. Keep the event-level test.

### 2. Closing the map executes gameplay input · High · Main game

At a bench with Sit available, press Tab, tap E while reading the map, then close it with Tab. The player sits on the first resumed tick. Reproduced with `tests/fast/bench.mjs`, the real `loadPeta` and keyboard events in jsdom, with map painting skipped.

- **Cause.** `jetty/src/main.js:245–251` stops updates while the map is open. `peta.js:353–380` clears some state on entry, but `player.js:40–58,122,158–162` continues recording fresh presses and delayed releases. The next tick consumes E.
- **Related risk from inspection.** G changes map graphics and can also trigger Put down via the unguarded action listener in `hands.js:415–418,489` and `peta.js:403`. Combat shortcuts and K also have independent listeners. Check each in the same test.
- **Acceptance.** While the map is open, only intended map commands run. After closing, no queued jump, interaction, movement or held action fires. Fresh input works immediately. Cover keyboard, controller and touch cancellation.

### 3. Start over restores the old save · High · Market only

In Chromium, I seeded a local market save with 789 pitis, loaded the built market in normal play mode, clicked Start over and read storage on the next navigation before game initialization. **The new page still received 789 pitis.**

- **Cause.** `src/main.js:1641` wipes storage and reloads. The outgoing page writes its snapshot back on pagehide or visibility change at lines 1627–1628. See also `src/save.js:1–4` and the promise in `src/shell.html:412`.
- **Acceptance.** Stop all save writers once reset begins. Check that a populated job log and balance reset across two reloads, preferences survive, and ordinary reloads still restore progress. Use a disposable browser context. The usual smoke test sets `window.still`, which disables these writes.

## Control gaps found by reading the code

| Situation | What is missing | How to verify |
| --- | --- | --- |
| Boarding a sampan | The fixed boarding animation and active rowing both use the mode `row`. Sprint remains available during the animation, although its step ignores input. See `jetty/src/boat.js:281–296,343–348` and `actions.js:6–10`. | Hide Sprint and suppress its stamina cost during the transition. Restore it when the first controllable stroke begins. |
| Climbing ship ladders | Ladders use `ship`, which enables Sprint. At full forward input, walking and sprinting both reach the ladder cap of 1.5 units per second. Sprint can still consume energy. The test checks a separate `ladder` name. See `ship.js:72–96`, `player.js:130–152` and `tests/fast/actions.test.mjs`. | Test actual ladder and gangway entry separately. Show Sprint only where it adds speed and verify energy before and after. |

These are source findings. The exact timing and visibility on a physical phone still need checking. A small improvement would be to let each transient state report which actions it accepts, then use that answer for both input and buttons.

## Test and release gaps

### Parkour is outside the default test command

`package.json:8` lists test files explicitly and omits `tests/parkour.test.mjs`. Running all top-level tests found five failures in that file. The fixture defines its own roofs, floors and obstacles. These failures establish a mismatch between the tests and current motion code. They do not establish that all five routes fail in the playable world.

| Test line | Observed failure |
| --- | --- |
| 48 | The route supplies no hang move to the path calculation. |
| 70 | Releasing the catch produces jump instead of fall and land. |
| 92 | An obstacle case returns catch where the test expects pull. |
| 105 | A rejected obstacle case returns climb where the test expects jump. |
| 127 | The seeded run fails its footing check before completing 100,000 inputs. |

First capture the failing seed step, position, move queue and support surface. Compare the hand-built fixture with current `jetty/src/scene.js` and `parkour.js`. Agree which ledges should be reachable before changing assertions. Restore automatic discovery of top-level tests and run a fast check on pushes. There is no tracked GitHub Actions workflow.

### The main game lacks an end-to-end check

Both `tests/smoke.py` and `tests/views.py` target `dist/market/index.html`. The touch test uses an isolated bench. House tests cover walking geometry. Add one short built-page check for a fresh profile entering Tok’s house, interacting with the keris, reaching 1511, opening and closing the map and returning to 2026. Also try a returning profile. Fail on page errors, missing assets or an unavailable first action. Keep routine input cases in Node to avoid rendering for every change.

### Offline support and loading

- **Offline shell.** In a fresh Chromium context the worker stored 225 entries. Both routes and sampled daylight and horse assets returned 200 offline. The uncached manifest and 192 px icon failed offline. `build.mjs` copies the manifest and icons but omits them from the saved list used by `jetty/app/sw.js`. Include those files and test a cold offline request after installation. The observed gap affects metadata and icons. It does not prove installed gameplay fails.
- **Initial load.** `jetty/ready.mjs` lists all 216 files under `assets/v1`. `jetty/src/load.js:1–25` starts fetching all 42.77 MB before a player chooses where to go. The phone profile changes rendering costs, but this list is shared. Measure cold launch to first input and peak memory before splitting optional content. Preserve offline completeness.
- **Reproducibility.** `jetty/app/icon.mjs` requires Node Playwright. `jetty/sculpt/bake.mjs` requires meshoptimizer. Neither is pinned as a direct dependency. The asset notes give a manual meshoptimizer install. Document exact versions and commands for regenerating assets separately from a normal build, which uses the checked-in files.
- **Documentation.** `README.md:5–7` still describes a small walking demo. The source map in `PROJECT.md` covers the market. Add a short guide to both routes, current controls, the 2026 opening, save limitations, graphics settings and the main game's entry points. Clarify the opening CC0 statement in `jetty/ASSETS.md` so the separate movement and code licences are obvious.

## What is still missing from the game

The latest main already includes a day/night cycle, phone/Deck/PC graphics profiles, Tok’s house, porch and yard, rowing, swimming, riding and combat. The following items are planned or undecided in [PROJECT.md](PROJECT.md#kiv). They are not regressions or approval to start implementation.

| Area | Current boundary and next decision |
| --- | --- |
| Saving and menus | The main game retains selected settings, opening completion, silat and scores. It lacks a full checkpoint for location, inventory, money, time and progress. The market has a separate snapshot. Define safe resume points and a pause/settings menu with language and control hints. |
| Story and world | Modern exploration reaches the gate. KL streets and shops, the link between KL and ancestral Melaka, and the main game's longer objective and ending remain open. The Third Shot belongs to the market. |
| Character and culture | Health and stamina exist. Focus, strength progression, training, optional decline, visible physique, the appearance shop, horse gear and historical writing with readable translations remain on hold. |
| Maritime systems | Existing sampans and boardable ships provide a starting point. Sailing, island trading, ship combat, crews and fleets remain planned. Jolt is a candidate pending measurements. |
| Steam readiness | A browser profile does not establish hardware performance. A desktop package, controller-only walkthrough, suspend/resume, text and frame-rate checks on physical devices, and a commercial asset-rights inventory remain open. |
| Maintenance | The large fight, mosque and room modules are already identified for later work. Add behavior tests around the pieces being changed before splitting them. |

## Verification record

Inventoried all 452 tracked paths. Automated checks covered the whole tree by file type. Manual review focused on entry points, controls, state transitions, persistence, loading, asset generation, deployment and tests. This was not a line-by-line review of every animation or a complete playthrough.

| Check | Result |
| --- | --- |
| Node 24.22.3 module parsing and esbuild import graphs | All 199 JS/MJS files parsed. All 98 main and 50 market source JS modules were reachable from their respective entry points. |
| Python syntax, JSON, glTF, web manifest and gzip checks | Parsed Python and structured files and decompressed all 28 gzip files successfully. |
| `npm run build` | Both pages built. All 222 asset files matched their source bytes, totaling 44,686,083 bytes. |
| `npm run test:fast` | 36 passed. |
| `node --test tests/*.test.mjs` after build | 128 passed, 5 failed, all in parkour. |
| `npm run test:touch` | Passed the isolated Chromium bench sequence. |
| `python tests/views.py` | Both market reference images matched. |
| Additional temporary probes | Keyboard block, map-to-bench interaction, market reset and offline fetches as described above. No probe files committed. |

The long market smoke suite and the combined `npm test` command were not rerun. No full rendered jetty playthrough, physical phone, controller, Steam Deck, SteamOS, performance benchmark or independent licence clearance was completed. The offline navigation checks verified responses, not full rendering.

**Suggested order.** Fix keyboard blocking and map input with event-level tests. Repair market reset independently. Reconcile parkour and bring it into routine testing. Then add one main-game browser journey before expanding the on-hold systems.
