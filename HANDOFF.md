# Keris Lab handoff

Checkpoint each step on `codex/missions`. Push to main only after verifying a playable mission.

**Now.** The story is settled. STORY.md is the spoiler-free page, and MISSIONS.md is the brief for the first three missions, which Codex builds. The owner plays as a user: no spoilers and no story questions to them. The lead holds the full story, in the session Keris story talk. Briefs A to F are done and reviewed. Mission 2 is built by the Claude coder in 1110f70 and switched off. **Next:** Codex finishes mission 1 and switches mission 2 on, as its note in INBOX.md says. The lead checks both. Older notes below that say the story waits for the owner are out of date.

**Opening review complete, 1 January 2027.** Read G in RESEARCH.md for the 900-second walkthrough, historical evidence and five proposed moments. The owner is settling the story in Keris story talk. Reconcile with STORY.md when available and wait for the owner’s approval before implementation. E and F reviewed through 909ae4b. See INBOX.md for the nighttime raga marker and return camera checks.

**Token limit from the owner:** keep at least 35 to 40% of the weekly plan free. It was 51% used at 22:16 on 1 January, so stop at about 60% until it resets on Wednesday. Do not start more sessions. Codex has 95% of its week left, so Codex carries round one. The task is at the top of INBOX.md.

Before implementing any pending feature, Codex will briefly investigate the player problem, check existing research or compare relevant games, and record a recommendation and trade-off in RESEARCH.md. Features remain on hold.

**1 January 2027.** Codex shipped A–D in 2627aad and reviewed the theft rule E (00a58d5). The Claude coder then built E's second round in 1c3b79a, which also fixes the blame moving to the next man when the keris changes hands. The lead checked A to E on 2ae2604 and they pass. Codex reviewed the second round of E. See INBOX.md and RESEARCH.md.

The lead session writes briefs and checks results, and does not code, at the owner's request. Keris common sense engineer checks briefs and finished rules and only reports.

## Bug hunt · started 31 December 2026

New features are on hold at the owner's request. A tester session plays the game and lists bugs in INBOX.md under "Bugs". A lead Claude session fixes them, most serious first. **Next:** take the top bug, reproduce it, fix it, look at a picture if it can be seen, run the suites and push. Tell the tester when a group of fixes is ready to check again.

**Travel, at the owner's request:** the way from 1511 to 2026 is now the keris in the kampung house (`pusaka.js`). Skip and the 2026 shortcuts are gone. **Next:** the owner confirms that house is the safe house they meant.

**Where the list stands (1 January 2027):** 44 bugs in INBOX.md. All are fixed and checked by the tester except three. 19 and 37 wait for the owner. 44 (a thin post or palm can hide him from the camera in the lane) was left alone because dodging thin posts would make the camera jump. There is now a brief that fades the post instead.

**Done on 1 January 2027, all ordered by the owner:** the map's folding list, own mark and self-riding horse, exercise limits, the loading screen and menu, R3 lock-on, stomp, the sepak raga contest, and the first lane of Kampung Baru (`kampung.js`). Nothing has been tried on a real Deck or phone.

**Waiting for the owner:** (a) does the owner like the lane? If yes, build the food street, step 2 in RESEARCH.md. (b) Answered: the horse race becomes a groom's job, brief F in RESEARCH.md. The common sense check is done. It waits for the owner to say build. (c) Should Pak Damar catch the leg less often than two in three stomps? Recommended: keep him hard. Do not change (c) before an answer.

**Next without an answer:** the logic engineer's list in INBOX.md. L7, L8, L9, L13 and L14 have briefs for Codex. After those, L1, L3, L4, L10 to L12 and L15 to L17. L6 needs the owner.

**First new feature:** Today's list (`today.js`) is on main, approved by the owner in the tester's conversation. New players start with three easy tasks (`FIRST`), also approved there. **Next:** the tester plays it. Visible trust, a cost for getting caught, more land work, uses for money and music are proposed but not approved. Taufik's muscles and shadow in 2026 also wait for a yes.

**Waiting until the list is short:** Taufik's muscles and shadow in 2026.

**Questions the owner has not answered:** is fighting two guards at once too hard, should a great voyage's reward (about 1,400 pitis) be capped, should guards lock him up when they catch him, should each ship keep its own race time, does he want difficulty options, auto-walk or a field of view setting, should sound captions start on, is it fine that the ancestor Damar knows all five moves, the Twin Towers, and whether to make the repo private.

**Waiting for the owner or the story:** KL streets, how the keris travels, the trailer, a check of the Jawi and Malay, and tries on a real phone, controller and Deck. The owner's Deck runs Windows. Its controls may reach the browser as keyboard keys unless the browser is started from Steam with the Gamepad layout.

**How to look at the game here:** Playwright for Node and Chromium are installed. Open `?test&try&scale=.75&profile=deck` (add `&now` for 2026). `__tick(dt, true)` skips drawing, so call `__tick(0)` and read the canvas in the same step. Turn him with `__hero.yaw`, because things behind the game's own camera are not drawn. Put several pictures on one sheet.

**How to run the Python tests in the cloud:** they need a Python environment with Playwright, and `/opt/pw-browsers` on the PATH.

## Second KIV batch · done on 31 December 2026

All of it is on main: Codex's movement, Focus, saddles, hair and faces, and Claude's moves, sea, shortcuts, documents, accessibility and market research. The top of PROGRESS.md describes each part and its questions for the owner. **Next:** the owner plays and says what feels wrong, and Codex reviews this batch. The owner is adding the game to Steam on a Deck that runs Windows, to get its controls seen as a gamepad. What is left in KIV waits for the owner or the storyline.

## KIV work that did not need the owner · done on 31 December 2026

All four Claude parts and Codex's yard workouts and clothing shapes are on main. The top of PROGRESS.md describes each. **Next:** Codex reviews the four parts, and the owner plays and says what feels wrong. The questions for the owner are two guards at once, the reward for a great voyage, the echo, and the frame rate at dawn and dusk. The storyline is being discussed in its own session, which writes STORY.md. Story, KL streets, trailer, Twin Towers, private repo and real device checks wait for the owner.

## Fun list · 30 December 2026

The Open section of INBOX.md has the three design briefs for Claude and the ship review with reproductions. The ghost races start near the palace road junction and off Upeh. The market reset is in `src/main.js`. The parkour tests use the current ledge and airborne movement, and `npm test` discovers them by default. Next, Claude can start the power spike. A hand-played race and trade voyage would help judge feel.

## Bigger ships, crews and sea fights · done on 30 December 2026

All three pieces are on main: the ship, trade and crew, and sea fights. See the top of PROGRESS.md. **Next:** the owner sails, trades and fights, and says what feels wrong. The first things to tune are in `float.js` (`PACE`), `trade.js` (prices), `raiders.js` (`RAIDERS`) and `battle.js` (`PACKS` and the wait between fights, `next`).

Anything added to the scene after loading that is see-through, or that a shader moves, must be pushed to `S.thin.base`. Otherwise the depth pass leaves black holes in it.

## Where KIV stands · 30 December 2026

Done and on main: saving, start and pause menus, hints, controller menus, asset rights, the cloth shop, a first Windows build, fitness and body, Jawi to read, and the sail with cargo runs. The owner said on 30 December 2026 to leave anything that depends on the story for later, so the goal, the KL streets and how the keris travels wait. **Next without a story:** new clothing shapes, training in 2026, and splitting the giant functions. PROJECT.md also has two lists, Making it more fun and, from 31 December 2026, Ideas from the owner's saved posts. The second waits for the owner. The owner should play first and say what feels wrong.

## Repository audit

See [audit01.md](audit01.md) for the review of 184a074. Its first lines say what is fixed and what is still open.

## KIV work · 29 December 2026

On main: the day and night cycle (`cycle.js`), the rest of Tok's house (`tok.js`, `denah.js`) and the performance profiles (`profile.js`). Tok's porch and yard are also on main (`yard.js`, `denah.js`, `now.js`). The briefs and replies are at the top of INBOX.md. **Next:** the owner plays on the phone and the Deck, walks out to Tok's gate, and says what to fix. Press P for frames per second. On 30 December 2026 the owner said to do KIV: menus, hints and saving are in, and PROJECT.md says what is next. The phone controls changed the same day: see the top of PROGRESS.md. Give a new action an icon in `icons.js`.

## Fast checks for jetty controls · 29 December 2026

On a fresh checkout run `npm ci`, then `npm run test:fast` for jetty gameplay. Sitting now offers Get up and, during the day, Watch the sun go down. Use `npm run test:touch` for real taps in mobile Chromium on the isolated jetty UI.

For the next mode, check `jetty/src/actions.js` and add an entry/exit test in `tests/fast/`. Keep special offers with the mode. See `tests/fast/bench.mjs` for a small setup that works in both Node and Chromium, and `tests/fast/field.mjs` to run a whole part, such as `fight.js` or `ride.js`, with the real models in Node. Shared maths is in `jetty/src/sums.js`.

## Jetty parkour · main

The owner wants every Keris change pushed directly to main. Parkour (1018936), mobile controls (bee6ece), hand contact (7007f9f), Budin’s kite (2d99563), moving hops and landings (c8a659f) and the ten animations (13fb372, `jetty/src/poses.js`) are on main. Codex reviewed the pose code. The owner wants gameplay improvements and no new missions. Keep tasks independent. The target is the left roof, a leap to the right roof and a safe drop. The owner asked to skip testing this pass. The new camera (55c8bda, `jetty/src/camera.js`) and sound (52e3808, `jetty/src/sound.js`) are on main, and the owner still has to judge the sound by ear. Claude added reactions to the people on the jetty (e812151). Codex added the last-metre takeoff window (979505d) and a new approach to the right roof from the loading platform near spawn (445446c). Both routes await playtesting.

**Now, 25 December 2026:** four Claude sessions are adding swimming, rowing, the boardable ship and a kampung ashore. Codex added the high route (e37834f) from the left roof over both gates to z = −18.25 in `jetty/src/scene.js` and `jetty/src/parkour.js`. It awaits playtesting. Next, review the four parts as they land. See the Beyond the jetty note in INBOX.md for ownership and `jetty/src/parts.js`.

A fifth Claude session is building the Melaka palace behind the kampung in `jetty/src/istana.js`. Its brief is in INBOX.md.

The horse and the elephant are on main in `jetty/src/ride.js`. See the Ride reply in INBOX.md.

A seventh Claude session is building guards and wanted levels in `jetty/src/wanted.js` and `guards.js`, and has `folk.js`. Its brief is in INBOX.md.

An eighth Claude session is building thieves and the Temenggung’s lock-up in `jetty/src/thief.js` and `lockup.js`. Its brief is in INBOX.md.

The masjid is done, in `jetty/src/masjid.js` and `devout.js`. The report is under its brief in INBOX.md.

All the parts named above are on main. The palace rooms are done, in `jetty/src/rooms.js`. Another Claude session is building `household.js` behind the palace. The brief and the Rooms report are at the top of INBOX.md.

The owner’s list after playing is done and live: movement, collisions, controls and hands. The brief and the four reports are in INBOX.md. Not tried on a real phone yet. Next: the owner plays and says what to fix.

The game can be installed and played offline. The report is at the top of INBOX.md. Next: the owner installs it on an Android phone.

**Done, 28 December 2026:** the man from 2026, the clear day, fighting, food, plants, the gallop and the keris changing hands are live. Files: `now.js`, `house.js`, `blade.js`, `grip.js`, `mind.js` (2026), `hours.js` (the day), `fight.js`, `silat.js`, `plants.js`, `fish.js`, `cook.js`, `raga.js`, `ride.js`, `dust.js`, `birds.js`, `heir.js`. `?test` opens the jetty directly and `?test&now` opens the house. The owner has not said what to fix yet.

**Done, 29 December 2026:** the 2 km Melaka is live: land, trees, Upeh and its bridge, Bunga Raya, Hilir, the rice fields, Bukit Cina, the jungle camp, 47 people, work, trade, a map (Tab) and a whistle for the horse (T). The brief, the files, the checks and what was not tried are at the top of INBOX.md. **Also done, 29 December 2026:** living water and a golden sunset. The brief, the files and what was not tried are at the top of INBOX.md. **Next:** the owner plays and says what to fix. The owner asked for a push to main after each finished piece, so progress is never lost.

**Also done, 29 December 2026:** the rest of Tok's house in Kampung Baru, phase 1 of the Kuala Lumpur story. Files: `tok.js`, `denah.js`, `house.js`, `now.js`. The reply is in INBOX.md. **Next:** the owner walks through it on a real phone and computer. The porch and yard are now done too. The streets are not approved.

## Start here

Continue the standalone Three.js prototype of Melaka's waterfront in 1511. Preserve the market the user liked. The user wants small, tested commits so Claude Code and Codex can take turns without relying on earlier chat messages.

Read AGENTS.md and INBOX.md. Check `git status --short --branch` and `git log -3 --oneline`.

## Where it lives

- The repo is `taufikhamid2000/Keris`, branch **main**. The user chose this over a separate keris-lab repo.
- The original Next.js Keris game is preserved, unchanged, on branch `old` (22a54cb). Do not edit it unless the user asks.
- Use `refs/tags/market-baseline` for the first playable version at `b5b8989`. The branch `refs/heads/market-baseline` points to the same commit. Use the full ref to avoid ambiguity.
- Cloudflare Pages (project `keris`, also at keris-26v.pages.dev) deploys main to keris.taufikhamid.com since 25 December 2026: `npm run build`, with output in `dist`. Every push to main is live. Vercel still builds a copy from vercel.json as a spare. To go back, point the `keris` CNAME at cname.vercel-dns.com.
- The ZIP and bundle are no longer needed.
- **Main page changed on 25 December 2026, at the owner's request.** The jetty (`jetty/`) builds to `dist/index.html`. The market (`src/`) builds to `dist/market/index.html` and is byte for byte what was live before. `tests/smoke.py` and `tests/views.py` now read the market page. To put the market back on the main page, revert the commit that added `jetty/`.
- Jetty files are in `jetty/assets/v1`, cached for a year. When one changes, use a new folder (`v2`) and update `DIR` in `jetty/src/scene.js`. Models' `.bin` files are gzipped and unzipped in the page.
- Both hosts cache `/assets/` for a year: Vercel through `vercel.json`, Cloudflare Pages through `jetty/_headers`. The site moved to Cloudflare Pages because Vercel's free plan has a monthly traffic limit. No file may be larger than 25 MiB there.
- Add `?test` to the main page's address for test hooks (`__hero`, `__pose`, `__bench`). Press P for frames per second.

## Rules for whoever edits next

These are easy to break by accident. Each one has a test or a way to check it.

1. **The opening and pier views stay the same unless the owner asks.** `npm test` ends with `tests/views.py`, which compares both views with `tests/golden/*.png`. If it fails, look at `tests/golden/*.actual.png`. If the change is deliberate, show the owner, then run `python tests/views.py --update` and commit the new images.
2. **`R()` in src/craft.js is one shared random sequence.** Anything that changes how many times `R()`, `pick()` or `R`-based helpers run during `build()` reshuffles every placement after it, including palms, the far boats and trees. Give new scenery its own seeded generator (`rng(seed)` from src/chickens.js). To remove scenery without reshuffling, build it and then `discard()` it, as `trees()` in src/land.js does around the menara.
3. **Some things only appear underwater, and the ocean is opaque from above.** src/seabed.js draws the deep-sea floor beyond the terrain mesh (a plane from x = `SEA` (60), where the terrain ends, to 156, with vertices on the terrain's grid so the join is watertight), seaweed, rocks, fish and the three wrecks with solid hulls and chests. They are drawn only while swimming. After changing terrain, the sea or the coast, dive to check: stand at a wreck from `window.debug.seabed().wrecks` and hold C.
4. **Controls live in one list.** src/controls.js maps all 18 standard-gamepad buttons to actions, keys and touch controls. tests/controls.test.mjs fails if an action loses any of the three. Change the list rather than wiring a button directly.
5. **Every line the player sees needs Malay.** Add the Malay to `MS` in src/words.js. tests/words.test.mjs scans the source and shell.html for English text without it.
6. **No code comments** (tests/comments.test.mjs).
7. **Doors and shutters are toggled solids.** Barred doors and shop shutters are entries in `solids` (src/body.js) whose `y0`/`y1` are set to -1000 when open. Searching, forcing and sleeping depend on src/homes.js.
8. **After each batch, leave a note in INBOX.md** for the other agent. Give the commit, what changed, what might affect their areas and what to check. Commit messages are short, so put the details here and in PROGRESS.md.

## Coordination

Codex is handling this design pass at the owner’s request. The earlier quota handoff was based on a mistaken reset window. The owner has final say.

- OPEN-01 and OPEN-02 are integrated on main. Codex implemented The Third Shot in 930ac48. Claude's crowd and birds came from 8c9b1f3. The combined implementation was tested at 1fa3349.
- The market opens peacefully. Choose **Play The Third Shot** or press V. Get close to the red mooring or the orders on the pier and press E. Both can be reached within 21 simulation seconds. V retries and R restores the market. See README.md for touch and controller controls.
- Read src/volley.js for the shared timeline, locations and four outcomes, src/mission.js for the interface and src/life.js and src/crowd.js for reactions. Keep the opening optional. The family story is a design proposal.

## Coast and controls · 18 December

Codex pulled through b336f61 and continued on main. The hills, coast, traveller and movement changes start at 13294c6. See src/rainforest.js, src/canopy.js, src/grove.js, src/traveller.js and src/main.js. The second checkpoint covers the chart and controls in src/map.js, src/main.js and src/shell.html, ending hints and muted-play captions. C is crouch. Change captions in the pause panel. README.md describes the controls.

## Next useful check

On the Windows Steam Deck OLED, compare the market at sunset, a ride to the istana and the foliage by the river. Press P for frame times, G for quality, O for third person and Tab to set a waypoint. Verify controller buttons in the actual browser. On a phone, try the whistle and map in both orientations, then play The Third Shot without coaching. Watch for missed prompts during the last shot. Cloud checks and remaining limitations are in PROGRESS.md. Ask the owner which area to prioritise before widening scope.
