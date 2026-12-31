# Decisions

- **31 December 2026, owner:** travel between 1511 and 2026 goes through the keris in both directions. For now it is kept in the safe house, read as the kampung house where he sleeps. The 2026 opening has no Skip.

## Movement and Focus · 31 December 2026

Keep the original run and jump as the minimum. Strength and parkour practice offset body load. Additional load costs stamina and lengthens landing recovery. The rear mat and two spare book stands use the masjid’s existing poses. Walking away always ends the activity. Prayer has no grading or gain message.

## Training and clothes · 31 December 2026

Taufik has his own fitness record. The bike stays in the yard until the story opens the streets. The 1511 save pauses in 2026, so the existing 2026 marker also stores completed reps. New game clears both.

Devi sells cuts separately from dyes. The baju uses the existing skinned shirt panels. The tengkolok follows the head bone and temporarily replaces only the previous wrap. Mak Som keeps her bun.

## Race your own best time · 30 December 2026

The horse loops through Bunga Raya and the lancaran loops around two islands. Racing uses the existing steering and local save. The time gap compares positions along the saved run between the same gates. Boarding, regular trade and hired hunts keep their usual controls, and routine robber spawns wait while the ship race is running.

## An unknown graphics chip gets the Deck profile · 29 December 2026

The Deck profile is the picture the owner already approved, so a wrong guess changes nothing. PC is used only for chips known to be strong. A profile is chosen at the start because shadow and picture buffers are made then.

## The study door shuts when he takes the keris · 29 December 2026

The rooms beyond the study have no history of their own to fade through. The door closes when he lifts the keris, so the change to 1511 stays inside the study and costs the same as before. The window shows Kuala Lumpur in 2026 and Melaka in earlier years, until the owner decides how the keris travels.

## The cycle fades between misty and clear skies · 29 December 2026

Day and sunset use a different sky, sea and shadows from evening, night and morning, so they cannot be mixed. At those two changes the last picture fades out over the new one. The other three changes blend slowly. The clock is on by default at 48 minutes and the setting lives on the map, which already works by touch, keyboard and controller.

## Test jetty controls without rendering · 29 December 2026

The two main touch buttons come from `primaryActions` in `jetty/src/actions.js`. A new mode starts with its own offers. It gets Jump, Sprint or the combat buttons only when it supports them. Space and gamepad A can still perform a mode's shortcut, such as getting up from a bench.

Use Node and jsdom to test the player, the available actions and the buttons together. Keep Playwright for checking layout and real pointer events. The test libraries stay out of the game bundle.

## The misty jetty keeps its flat water · 29 December 2026

The first evening on the jetty is the look the owner liked, so the swell starts only as he leaves it, and by day. The two seas swap where the mist hides the change.

Time still stands still until the player moves it. The sunset comes when he rests until then, or when he sits down and chooses to watch it. A clock that runs by itself would end the sunset while he is still walking to the beach.

## Melaka stops at 2 km · 29 December 2026

The owner shared a reel about a 189 km world on phones, cut into 7 km pieces. Keris doesn't need that trick: positions stay exact for several kilometres, and a big empty land would be dull. Two kilometres gives the horse about a minute and a half of road in each direction and leaves room to fill every place. Only what is near him is drawn in full, and only the walls near him are checked.

Upeh and Hilir were the suburbs on each side of the river in 1511, so the names are real. The layout is invented.

The horse comes to a whistle by appearing out of sight, 25 to 40 m away, and galloping the rest. Walking it across the whole map would take minutes and could get stuck.

The map is drawn by code when he first opens it, because the page has no room for another picture.

## Two times, one keris · 28 December 2026

The owner found that someone had already made a game like this one and asked for something different: a 26-year-old man from 2026 who syncs with his ancestors in 1511. That idea alone is close to Assassin's Creed, so the link is a family keris instead of a machine, and the player becomes whoever holds it. 2026 is first person and 1511 is third person, so it is always clear whose body it is. The keris as the link was Claude's proposal, and the owner said yes to building it. The names and the family are still the owner's to decide. The keris can pass to three people so far: Pak Damar, Mak Som and Hang Wan. The one who gives it away stays in the world as a person he can talk to, so nobody disappears.

## Preserve a small playable reference

The `market-baseline` tag at `b5b8989` preserves the first standalone build. Keep a way to return to the peaceful market while testing gameplay. The original game is preserved on the old branch of the same repository.

## Browser prototype

Three.js and esbuild make a single HTML file that can be opened on the Windows handheld. All art and audio are procedural. This choice keeps iteration cheap. A future commercial engine choice is still open.

## Rendering

The water uses a mirrored camera. While the view is stationary the renderer can reuse its previous reflection for up to about 67 ms. Water animation still runs every frame. Camera movement, viewport changes and lighting changes invalidate the cached view.

Automatic scaling starts at full quality. Two consecutive slow measurement windows with a mean over 35 ms lower quality one step. Eight windows under 19 ms allow a step back up. The timer resets after changes. Manual High, Balanced and Low use 100%, 85% and 70% of the capped base resolution. The lower two turn off multisampling. These are tuning choices to test on real hardware.

## Continuity

A small commit, its tests and one shared handoff make the next editor independent of chat history. The owner chose the public Keris repository for this handoff. Codex leads design and Claude implements the briefs. The owner has final say. A Git bundle keeps history available across machines when a remote is unavailable.

## The Third Shot · optional opening

The player has control from the first gun flash. A signal from the covered sampan competes for attention with the firing orders on the burning pier. Both tasks can be done in either order. The third gun fires at 21 simulation seconds, the shot lands at 24 and the ending appears at 26.5. Four outcomes change what the player knows or saves. The conquest itself stays fixed. The family mystery and these timings are proposals for playtesting.

The timeline and strike locations live in src/volley.js. They drive sound, effects and character reactions. The guide pauses the clock. Each retry resets the encounter and the crowd uses elapsed mission time so reactions can be reproduced. Returning to the market restores ordinary exploration.

The family signal follows the same three-pause-two rhythm in both places. The answer can start from 14 through 17 seconds, after the orders have been read and the sampan has drifted away. This leaves four seconds for the cue and its caption before the gun fires. The answer is an optional clue. It adds no objective and changes no ending.

## A chart that helps players get home · 18 December

Keep the harbour as the starting view. The old market boundaries crossed newer water routes. Use distant islands for the horizon and keep a navigable channel to each wreck. Draw the chart from terrain and building data. Show direction and distance to one temporary waypoint. Players still have to read the roads, river and shoreline to choose a route. Opening the chart pauses the simulation. During the volley the mission markers take priority.

Keep combat and tools directly accessible on touch. Move less frequent camera, time, reset and sound controls behind the ellipsis. Keep the market reset visible during the volley.

## The jetty replaces the market on the main page

The owner chose a realistic, foggy look and wants the new version at the original link even though it is much smaller. How Keris plays stays; how it looks is rebuilt. The market stays playable at /market/ and its source stays in `src/`. The jetty uses downloaded CC0 assets, so it is no longer a single offline file. Budget stays US$0.

## Jetty movement and animation · 25 December 2026

Parkour owns the point between the feet and the facing angle. The body follows the same normalized progress through each move. The hero has only idle, walk and run clips, so the moves are posed in code. A catch leads to a short hang and automatic pull so the roof route only needs movement, run and jump.
