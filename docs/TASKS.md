# Working together on Keris

Claude sets priorities and assigns work within the owner's goals. Follow the queue in order.
Send blockers or conflicts to Claude. Leave creative decisions to the owner.

## Claude queue (in order)

1. LOOK-01: low-poly facet palette and distance haze, after styles #601 and #570 of petergpt/cpp-3d-styles (MIT).
2. LIFE-01: fill the streets near the player: denser crowds where the player is, more stalls, porters with shoulder poles, animals, townsfolk working the sawah (flooded paddies, young shoots, harvest), and cooking smoke, within the phone budget (no carts until a source shows them in Melaka).
3. HOUSE-01: some houses gain a rumah dapur (kitchen house) joined by a covered selang, so homes vary in size.
4. WATER-01: clear refracting shallows, our own code (depth colour, refraction, caustics, foam), simple on Low.
5. SHIP-01: a jong anchored in the roads that the player can board and climb (deck, masts, rigging). Check its size and the offshore anchorage in sources first.
6. TRAVEL-02: fast travel becomes a ride you see: hire a perahu tambang at a jetty, a short skippable trip along the river or coast.
7. MENU-01: revamp the settings, pause menu and submenus: clear hierarchy, Melaka character, full DS5 navigation, readable over the scene. Read the uizze/uizze anti-ui-slop and ui-design skills on GitHub for guidance; install nothing.
8. FOOD-01: assigned to Codex.
9. Change sounds by the owner's listening notes. Notes so far: the town chatter sounds alien, and hooves sound like concrete instead of dirt.
10. Integrate finished work, run final checks and verify releases.

## Codex queue (in order)

1. FOOD-01: better fishing (bite cue, taut line, fish by season, catch journal) and a campfire cooking loop: grill the catch, eat it for a short stamina or healing bonus. Guidance: MengTo/Skills build-game-fishing and build-game-cooking on GitHub (MIT); read only, install nothing. Old saves must load; Low stays light; all text in strings as [Malay, English].

## Task register

| ID | Work | Owner | Reviewer | Status |
| --- | --- | --- | --- | --- |
| WORLD-01 | Townsfolk jobs | Claude | - | Done in d2bb6bc |
| WORLD-02 | Street events | Claude | Codex | Done |
| WORLD-03 | Named townsfolk and follow-up jobs | Claude | Codex | Done |
| WORLD-04 | Story missions from the town | Claude | Codex | Done |
| WORLD-05 | Jebat as the hero | Claude | Codex | Done |
| WORLD-06 | Pakatan Bayang clues and Kitab entry | Claude | Codex | Done |
| WORLD-07 | Kota Batu epilogue and return to free roaming | Codex | - | Done from Claude's approved draft |
| ENG-01 | Check live model entries and withhold the manifest on upload failure | Codex | Claude | Done, reviewed by Claude |
| ENG-02 | Share one verification command between local development and CI | Codex | - | Done |
| ENG-03 | Uploader: name the file and show storage's reason on failure; explain a failed manifest send, with a test; do not exit successfully when started through a junction; do not list file types that are never uploaded. | Codex | - | Done |
| ENG-04 | Select model files for incremental releases | Codex | - | Done |
| ENG-05 | Reuse decoded model geometry across walking tests | Codex | - | Done |
| ENG-06 | Add an owner-run Low quality phone benchmark | Codex | - | Done |
| ENG-07 | Patrol recovery and reactions | Codex | - | Done |
| ENG-08 | Follow-up inputs and contact checks | Codex | - | Done |
| ENG-09 | Stealth consistency | Codex | - | Done |
| ENG-10 | Swimming and boat movement near banks | Codex | - | Done |
| ENG-11 | Open map rendering performance | Codex | - | Done |
| ENG-12 | Horse handling | Codex | - | Done |
| ENG-13 | Rider spacing and route refresh | Codex | - | Done |
| ENG-14 | Environmental audio | Codex | - | Done |
| ENG-15 | Autosave recovery | Codex | - | Done |
| ENG-16 | Model loading and animation memory | Codex | - | Done |
| ENG-17 | Vitest transform cache and gate test runtime | Codex | - | Done |
| AUDIO-01 | [Sound shortlist and Malay audition candidates](AUDIO.md) | Claude | - | Done, scouting only |
| AUDIO-02 | Dirt and timber steps, water entry and a successful parry cue | Codex | - | Done |
| AUDIO-03A | Seven original combat and guard sounds | Claude | - | Done in 644b14b |
| AUDIO-03 | Combat and guard audio, distance, priority and mixing on phones | Codex | - | Done |
| AUDIO-04 | Hooves, thrown things, torches, climbing, landing and out of stamina | Claude | - | Done |
| AUDIO-05 | Town murmur that follows the people nearby | Claude | - | Done |
| PLAY-23 | Sprint jump skips in missions and on the open map | Codex | Claude | Done: prison and cave walls raised |
| WORLD-10 | Leftover English text in the code | Codex, Claude | - | Done |
| WORLD-11 | Foreign merchants greet in their own tongue, and the language facts | Claude | - | Done |
| PLAY-24 | One real bug in riding, boats or swimming | Codex | Claude | Done in b2854a8: a stuck called horse says it cannot reach you |
| TALK-01 | Face-to-face talking: camera, gestures, smaller panel | Claude | - | Done, awaiting the owner's feedback |
| LOOK-01 | Facet palette by hour and distance haze (styles #601, #570) | Claude | - | Queued |
| LIFE-01 | Busier streets near the player | Claude | - | Queued |
| HOUSE-01 | Kitchen houses joined by a selang | Claude | - | Queued |
| WATER-01 | Clear refracting shallows with caustics and foam | Claude | - | Queued |
| SHIP-01 | A jong to board and climb | Claude | - | Queued |
| TRAVEL-02 | Fast travel as a visible ferry ride | Claude | - | Queued |
| MENU-01 | Settings, pause menu and submenus revamp | Claude | - | Queued |
| FOOD-01 | Better fishing and campfire cooking | Codex | Claude | Assigned |

## Before editing

1. Follow AGENTS.md. Claude controls the main checkout. Features are built in a linked worktree of this clone
   starting from current main. Separate clones cannot share claims or messages.
2. From the repo root check your inbox (see [HANDOFF.md](HANDOFF.md)) and live claims.
   Claim every intended file or directory. Substitute your agent, assigned ID and paths.

   ```powershell
   node scripts/coordinate.mjs status
   node scripts/coordinate.mjs claim Claude TASK-ID scripts/example.mjs
   ```

3. A failed claim grants nothing. Stop on conflict. Never edit another agent's files.
   To expand scope, stop editing and reclaim the full set while the checkout is idle.

## Finish and integrate

1. Commit locally. When the owner requests review, send the other agent the hash
   and risks. Review read-only and reply by inbox. Resolve findings before release.
2. Codex sends the tested commit hash, checks and risks by inbox and releases the linked claim.
   Claude claims the task and paths on clean main and integrates that commit. If the next task
   needs the same files, wait for integration before reclaiming them.
3. Claude reserves the build with `node scripts/coordinate.mjs build Claude TASK-ID`.
   Only one build at a time. Run final checks, uploads and pushes only from main with its models
   present. Check the integrated result before pushing. Report skipped tests and why.
4. Release paths and build with `node scripts/coordinate.mjs release Claude TASK-ID` from the
   claiming checkout. Notify the feature owner of integration and check your inbox after each task.

Claims are advisory. They do not block editors or Git. The helper stores local records under the Git common
directory in `keris-claims`. After a crash, verify the session has stopped and inspect uncommitted work
before releasing its claim from the original checkout. Never clear a claim based on age alone.
If the helper stays busy, check for a stopped helper before removing an empty stale `busy` directory.
