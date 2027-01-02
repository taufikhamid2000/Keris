# Progress

## Mission 3 and mission 2 polish · 2 January 2027 · 6819228

- npm run build passed. npm run test:fast passed 257 tests after fixing an unindexed mesh that broke startup. The other 133 Node tests, npm run test:touch, python tests/smoke.py and python tests/views.py passed during development. After the last camera adjustment the build and 15 focused mission tests passed again.
- Software Chromium completed mission 3 in Malay and resumed a staged mid-mission save in English through completion and continued play. Confirmed the stored completion flag. Reviewed both missions at 844×390 and 1280×800. Parallel renders ran out of memory, so the successful checks used one browser sequentially.
- Used scripted keyboard input, positions and mission 1 progress. No uninterrupted manual run from title, full touch playthrough, physical phone or Deck test.

## Mission 1 and integration · 1 January 2027 · 9d5e25b

The initial branch passed 247 fast tests, 133 other Node tests, the touch bench, smoke tests and view comparisons. Software Chromium checks covered keyboard interactions and a separate emulated Malay phone opening. After integrating 1110f70, npm run build and 19 focused tests passed. The integration test exercises activation, reload and completion. Physical devices and a full manual playthrough on the merged revision remain untested.

## Mission 2 of MISSIONS.md · 1 January 2027 · 1110f70

Built by the Claude coder in `dinner.js`. **A player sees nothing new yet.** Mission 1 switches it on with `dinner.begin()`. No details here, because the owner plays unspoiled.

- **Checked:** seven new tests, 249 fast tests and 133 others pass. Played from start to end by script in Chromium at Deck size in English and at phone size in Malay, with pictures.
- **Not tested:** a real Deck or phone, real touches and key presses, a save and reload in the browser, and the switch from mission 1.

## The horse race is now the groom's job · 1 January 2027

Brief F in RESEARCH.md, built by the Claude coder. Pak Alang is in `alang.js`.

- **What the player notices:** Pak Alang stands by the Sultan's horse from 7:00 to 19:00. Ask him, take the horse once round Bunga Raya on the same loop, and bring it back for 4 pitis, once a day. With his leave the guards stay quiet about the horse. Without it they react as before, and he shouts "Hey! He's not yours to call!".
- **Leave** belongs to the man who asked. It ends when he gives the horse back, or rides more than 60 m from the loop and more than 20 m from the line between the loop and the horse's home. The roads the horse takes stay within 8 m of that line.
- **The daily task** is ticked when the horse is back, not at the last circle. Its arrow goes to Pak Alang, the start, each circle and back.
- **Saved:** who has leave, whether the round is done, and the day he was paid. Old saves and best times load. The ship race is unchanged.
- **Checked:** ten new tests, 241 fast tests and 133 others pass. In Chromium the horse found its own way from Pak Alang round all five circles and back, with no wanted marks and 4 pitis paid. Pictures in English and Malay.
- **After Codex's review:** the offer belongs to the man who asked, and Pak Alang checks the guards, the shout and the horse again when he accepts. 242 fast tests pass.
- **Not tested:** a real Deck or phone, touch, steering the round by hand, a real save and reload in the browser, and the frame cost of one more person.

## The shout rule, second round · 1 January 2027

Four fixes from the cheat test, built by the Claude coder.

- **Only the thief gets the blame:** the three minutes belong to whoever held the keris at the theft. The item stays stolen whoever carries it.
- **No free trust:** a stranger still takes a stolen gift and says thank you, but it earns nothing.
- **Her own goods:** the robbed seller takes her item back when he shares it, without thanks or trust, and stays angry. Her line when he tries to sell it is now "I won’t pay for it", because she does touch it when he gives it back.
- **Mak Som and Mak Dara** refuse to sell to him for three minutes after a theft, as the town sellers do.
- **Checked:** three new tests and changes to the others, 231 fast tests and 133 others pass. In Chromium, in English and Malay: three stolen gifts to Cik Melor left trust at 0, Cik Bunga took her fruit back, Wak Long bought honest fruit from the other man, and Mak Som and Mak Dara refused to sell. The change of man was set by script, without the real handover.
- **Not tested:** a real Deck or phone, touch, and the real handover of the keris.

## Camera, trees, boats and dialogue · 1 January 2027 · 2627aad

- The 2026 yard shader clears the view outdoors in third person. Software Chromium showed the player at both #44 positions and solid obstacles after turning away. The edge is grainy. Frame cost and physical devices remain untested.
- Tree placement now checks buildings and market aisles before selecting jungle trees. All five reported seeds went from trees to empty. The four relocated boats appeared afloat in the river views. The placement scan fell from the reported 26 to 16 findings (nine slope checks and seven other boats).
- Verified both Malay keys for black pepper and tanjung. The initial npm run test:fast passed 224 tests before merging E. All four theft tests passed separately after merging. npm run build passed. Ran look.mjs and sense.mjs with local Chromium launch settings and a temporary lane script. Restarted the placement scan separately due to memory pressure.

## The shout rule for stealing · 1 January 2027

Brief E in RESEARCH.md, built by the Claude coder.

- **What the player notices:** after "Thief!", the robbed seller and everyone within 15 m of the seller refuse what he sells or shares for three minutes, and refuse the stolen item for good. The buttons stay, the person says why in one line and he keeps the item. People further away deal with him as before.
- **How:** `steal()` in `hands.js` marks the item with the ids of those who heard, from `folk.list` and `rakyat.people`. Sell (`fish.js`) and Share (`cook.js`) ask `hands.refuse()` first. `save.js` keeps the mark of the item in his hand, and old saves load without one.
- **Checked:** four new tests in `tests/fast/steal.test.mjs`. In Chromium at the Upeh stalls, in English and Malay, Cik Bunga and Wak Long refused a stolen mango and Melor, who was too far to hear, took it. Money and trust did not move on a refusal. 228 fast tests and 133 others pass.
- **Not tested:** a real Deck or phone, touch, and the sellers in the kampung and at the jetty.

## Second round of fixes from the tester · 1 January 2027

- **27 and 28, properly this time:** crouching carries on under the kampung house, and the first spot offers the stone again. The larger reach to the sampan now needs him to face it.
- **36:** the phone button changes to Stomp. **38:** a beaten man can be stomped three times and can no longer kick a weak player to death.
- **39:** the rivals differ now. Tun Mai and Kulup send balls that need better timing and are less upset by good kicks. In 12 scripted contests each, a player with steady, average and clumsy timing beat Seman 12, 12 and 12 times, Kulup 12, 10 and 6, and Tun Mai 7, 2 and 1.
- **40:** a player who never drops the ball is asked after 15.
- **37 waits for the owner:** Pak Damar catches the leg in about two of three stomps.

## Kampung Baru: the lane outside Tok's gate · 1 January 2027

The owner asked for Kampung Baru to be explorable. This is step 1 of the plan in RESEARCH.md.

- **The gate opens**, and the lane (`kampung.js`) is built at that moment, so nobody pays for it before. About 88 metres end to end, at night, dry or in the rain.
- **Places:** a fried banana stall with Mak Cik Ros, a small surau, the blue house where Nek Yam stands on her porch, a badminton court on open ground, six new houses, street lamps, and road works and a closed gate as the two ends. Eight new things to look at or people to talk to, each person with four lines that hint at the keris. In English and Malay.
- **Changed from the plan:** everything is closer together than the plan's map, no parked motorbikes and no hens. The people are 1511 models in other colours. All names, shops and houses are invented.
- **Cost:** 15 more objects and about 82,000 more triangles than the yard. In software Chromium a frame in the lane took no longer than one in the yard. Not measured on a Deck or a phone.
- Three new tests: the lane is shut until the gate opens, every person and sight can be reached on foot, and every line has Malay. The gate was opened and closed from both sides by script. Pictures in English on a PC page only.
- **After the tester's walk (41 to 43):** a fence and hibiscus close the field behind the stall, the flower pots by the surau are solid, and both ends can be looked at from close up.
- **Next:** the owner walks it, then the food street.

## Sepak raga: the boys ask him to play for the kampung · 1 January 2027

The owner said the game felt empty after ten kicks and asked if there was a tournament back then.

- **History:** the Sejarah Melayu describes sepak raga at the Melaka court, including a visiting Raja of Maluku who kept the ball up a hundred times and more, and the prince who killed Tun Besar when the ball knocked off his headcloth. No source found mentions a tournament. Organised contests with a net came in the 1930s and 1940s. So this is a challenge between kampungs, not a cup.
- **Play:** after ten kicks the boys talk about a rival and ask him to play. Yes: a little later the rival stands in the ring with five people watching. First to three. Whoever drops the ball gives the other a point. A well-timed kick is harder for the rival to return. No: he can start it later with "Play the contest".
- **Three rivals**, each better: Seman of Upeh (10 pitis), Kulup of Hilir (20), Tun Mai from the court (40). They are invented. Wins are saved. After a loss he can try again at once.
- Three new tests. Won 3 to 0 by script against Seman in English and Malay, with pictures. Kulup, Tun Mai and how hard it feels by hand are untested.
- **Also:** bugs 32 to 35 from the tester, and the title picture behind "Turn your phone".

## Lock-on, and hitting a man on the ground · 1 January 2027

Both asked for by the owner.

- **R3 locks the camera on a fighter** (B on a keyboard, the middle mouse button, a button on a phone). The camera and the blows stay on him. Flick the right stick to change man. It moves to the next man when he falls. Press again to let go. On the map R3 still places a mark.
- **Stomp:** near a man on the ground, Strike becomes Stomp. He steps in and stamps, then kneels and punches, in turn. The camera swings to the side so it can be seen.
- **The risk:** the man may catch the leg. Then the player is hurt and lies on his back for 1.4 seconds while the other man gets up first. The chance (`risk()` in `blows.js`) starts at 24%, goes up when he is stronger than the player (by the Strength number) and by 16% for each stomp in a row, from 8% to 80%. A beaten man can still kick, about half as often, but stays down.
- Stomping a guard counts as a crime. Stomping Pak Damar is allowed, and he is the strongest of all.
- **Also fixed:** bugs 25 to 31 from the tester. On the map the right stick now moves the cross and the left stick moves the map.
- The recorded fights in `sim.test.mjs` were renewed. Two-thug play was compared frame by frame with the version before: only the new button differs. In Pak Damar's the scripted player now stomps.
- Pictures from the game camera and from the side, by script, on a PC page and a phone page. A real controller and how fair the risk feels are untested.

## A new loading screen and main menu · 1 January 2027

The owner asked for one that looks like a big studio made it, researched first. Built from the design in RESEARCH.md.

- **One picture, never black.** Loading and a new game's title are the same view: the keris in yellow cloth on Tok's desk, rain and Kuala Lumpur behind it. The still is `assets/ui/desk.jpg`, made with the game's own camera (`poster()` in `now.js`). It fades into the live room, and a new game pulls the camera back to Taufik.
- **A saved game** shows the place where he is, with Continue first. From the second start, its loading picture is a small shot of his own game, kept in the browser as `keris-shot` and refreshed after a save.
- **Fewer pages.** The title has Continue, New game and Settings, plus Quit in the app. Controls, Change keys, Credits, the old market game and Install moved into Settings, which has five tabs: Game, Controls, Sound, Screen, About. LB and RB change tab, or Q and R.
- **Left out of the design:** the small line with the place and hour under Continue.
- Pictures on a PC page and a phone page in software Chromium, for a new and a saved game. The fade, the camera move, a controller and real devices are untested. A second start was seen in Malay with the saved picture.

## Exercise that tires him · 1 January 2027

The owner could press forever "as if I have unlimited stamina". The rules come from RESEARCH.md, with small changes.

- **Weights:** hold to lift, let go in the gold band at the top. A miss gives half and costs half as much again. **Bike:** hold and let go to keep the needle in the gold. Flat out is not training.
- **Stamina:** each lift costs about 17% at the start, less as he gets stronger. Under a third he slows and shakes. When it runs out he has to rest to 60%, about ten seconds. Pressing does nothing until then.
- **Three sets a day** for each, saved with his body. Then he says it is enough. A new game day brings three more.
- A full day of weights takes him from 15 to about 17 Strength. Changes show when a whole point is gained.
- Three new tests. Both stations were played by script in software Chromium on a PC and a phone page, with full-page pictures. How it feels by hand, a controller and real devices are untested. With time standing still no new day comes, so the sets do not come back.

## The map: a folding list, your own mark, and a horse that knows the way · 1 January 2027

All asked for by the owner.

- **Today's list** now lives on the map page as a panel that folds. O, ◀ or the list button opens the map with it unfolded. Y or its title folds it.
- **Your own mark:** press R3 or X on a controller to mark the middle of the map, or tap or click a place. Do it again on the mark to remove it. A line on screen points to it, it is saved, and it goes when he arrives. L3 centres the map on him, which R3 did before.
- **The horse finds the way** (`jalan.js`): on horseback, one button sends it to your mark, or to the marked task if there is no mark of your own. It follows the roads and both bridges and steps around people. Steering takes over at once.
- In software Chromium it rode from the kampung to Upeh (64 s), Hilir (70 s) and the rice fields (86 s). It was not tried to the jungle, to islands or to places inside yards. A mark in the sea cannot be reached, and after a while the horse gives up and says so. All suites passed. Not tried on real devices.

## Tackled, told off and locked up · 1 January 2027

The owner threw stones at guards, could not fight back and was only sent home.

- **Fight back:** while guards chase him and one is close, the button says so on every device. It was always possible, but only the keyboard had it.
- **Being caught** (`penjara.js`): a guard grabs him. Press again and again within about a second to break free, which costs stamina and starts the fight. Otherwise he is thrown face down, told off for what he did, and led away with his hands behind him.
- **The cell:** he really goes to the lock-up. Pay 10 or 20 pitis, wait until morning, or crawl out through the loose log. About seven seconds after that they notice and hunt him again. It costs a point of trust, and stolen goods in his hand are taken. Being in the cell is saved.
- In water, in the sampan or on a horse he is taken without the fall.
- **New day:** sleeping in the evening now gives a new day, list and cargo. `dock.js` only noticed a jump of twelve hours before (L2 in INBOX.md).
- **Fixed after the tester found it:** the screen stayed black in the cell. The pictures had been taken from the game canvas, which does not show what lies over it. Take pictures of the whole page.
- All four ways out were run in software Chromium and the stages checked in pictures. All suites passed. Not tried on real devices. Losing a fight to guards still sends him to 2026.

## Talk to anyone, hit, crouch, and pray with the jemaah · 1 January 2027

All asked for by the owner after playing.

- **Talk** (`bual.js`, lines in `tutur.js`): look at someone and press L2, X on a keyboard, or the talk button on a phone. Then Be nice, Be rude or Hit. About thirty named people have lines of their own. Everyone else draws from lines for sellers, elders, children, guards, sailors, farmers, the masjid and the palace. They remember rudeness in the saved game and cool down by a step each day. Rudeness costs a little trust. Insulting a guard twice brings a warning. In a fight L2 is still Focus.
- **Hit:** Y or RB on a controller when nothing else is offered, and a button on a phone. It was possible before, but only the keyboard had it.
- **Crouch** works anywhere on open ground: C, B or a phone button. Guards see him from about half as far. At an edge the same button still climbs down.
- **Pray** anywhere on the masjid floor or porch, facing the qibla. When the drum calls, he can walk to a free place in the row and follow the imam. If he joins late he makes up what he missed.
- Checked in software Chromium by pictures, with a simulated controller and a phone page. The late join was timed, not watched. All suites passed. Not tried on real devices. The Malay lines need a native check. The people in the 2026 yard cannot be talked to, because there are none yet.

## Rain that stops, and hands that open doors · 1 January 2027

Both asked for by the owner after playing.

- **Rain** (`hujan.js`): showers last about a minute and a half to two minutes, then it stays dry for about three to five. The sound, the window drops, the yard and the puddles follow. The ground takes about a minute and a half to dry.
- **He notices:** in the open he covers his head, hurries, gets darker as he soaks, and says so. He drips on Tok's floor and comments when it stops.
- **The gym** has a small zinc roof on four posts, because nobody leaves weights in the rain.
- **Doors and light switches:** he steps to them, puts his hand on the knob or switch, and then it moves. The study door has a brass knob. It works in third and first person. The 1511 doors were not touched.
- Each was checked in pictures from software Chromium. All suites passed. Not tried with a controller or on real devices.

## Huts and palms out of the sea · 1 January 2027

- **The owner found** closed huts and coconut trees standing in deep water around the jetty. Three huts and five palms were a backdrop for the old foggy evening in `scene.js`, and the clear day exposed them. All eight are gone. No session had looked at the jetty from the sea by day.
- All 407 houses in the wider map stand on land. Trees there were not all checked. A new session, "Keris logic engineer", looks for things that make no sense.
- Six views from the jetty and the water were compared in software Chromium, and the opening view is the same. All suites passed.

## A catch is saved at once · 31 December 2026

- The game now saves while he fishes and right after a catch, so closing it early keeps the fish and the tick. A saved fish also keeps its weight, so it sells for the same price after loading.
- Checked with a real catch and two reloads in software Chromium. All suites passed.

## Fixes to Today's list · 31 December 2026

- **Sampan:** "Row" is offered from further away, the arrow points to the deck beside it, and while the task is marked he cannot run off that edge (`edge` in `today.js`). From five places, walking and running, the old build dropped him in the sea six times out of ten and the new one never did. The edge opens again after the task.
- **Map:** markers step aside to the sides and up, never down into the sea.
- **Captions** are narrower on a sideways phone so they stop before the task line. Worked out from the sizes, not seen in a picture.
- **Horse race** is off the first day's list, because palace guards chase him for the horse. It still comes on later odd days. The owner decides whether guards should let him race.
- All suites passed. Not tried on real devices.

## Today's list · 31 December 2026

- **Owner approved this** in the tester's conversation. A new player reached 1511 with nothing to aim for except "Pick up the stone".
- **How it works** (`today.js`): O, ◀ or the list button opens five things to do. Two are near the jetty, one is land work, one is a race and one is sea work. Pick one and it gets a gold pin on the map and a line with an arrow and distance on screen. Cargo and hunts change their line as he goes: clerk, ship, then the place. Finished ones get a tick, and new ones come when the game day changes. A marked task stays until it is done.
- The list, ticks and mark are saved. The hint for it comes right after looking and walking. The button glows when there is a new list.
- Activities report with `h.done?.("fish")`. For a new kind of task, add it to `TASKS`, to `STEPS` if it moves, and call `h.done`.
- **Map:** the horse, keris, ship and boat markers step aside for the gold pin and each other.
- **Checked** in software Chromium on a PC, a phone held sideways in Malay with Larger text, and an upright phone. Eight of the eleven tasks were ticked through the game's own code by script: the four jobs, sparring, cargo, a hunt and the horse race. Fishing, the ball game and the ship race were not played through. All suites passed. Not tried with a controller or on real devices.
- There is no extra reward for finishing the list.
- **First three tasks**, approved by the owner the same day: a new player starts with catch a fish, spar with Pak Damar and row the sampan (`FIRST`). The full list opens once all three are done, or at the next new day. Older saves skip them. Sparring counts win or lose, and rowing counts after 15 metres. If his hands are full, the fishing line says to put the thing down.
- In software Chromium on a new game at 19:00, a script caught a real fish, rowed out with W and got both ticks. The loss of a spar was not played.
- The horse belongs to the palace, so guards may chase him. The race task now says so.

## Map marker, captions and the keris words · 31 December 2026

- **Map:** the keris marker steps aside when the horse's marker would cover it, at every zoom. It can sit up to 25 pixels from the real spot.
- **Captions** and "+pitis" move up when a long tip needs the room on a phone held sideways (`--tip`).
- **Phones** now show "Take up the keris and wake in 2026" beside the keris button.
- Old and new builds compared in pictures from software Chromium, in Malay with Larger text. All suites passed. Not tried on real devices.

## Seeing the float · 31 December 2026

- While he fishes, the camera settles to one side so his body does not hide the line. If the player moves the view while waiting, it stays there until the next cast.
- Phones now show "Pull when the float goes under" and "Now! Pull!".
- Checked with real bites in software Chromium at the first jetty spot, starting from four directions. The other three spots and real devices were not looked at. All suites passed.

## Back to 2026 through the keris, and no Skip · 31 December 2026

- **Owner's request:** he can only travel from 1511 to 2026 with the keris. It rests on a yellow cloth on a low table in the kampung house where he sleeps (`pusaka.js`). "Take the keris" starts the same trip as before, and he comes back to that spot. A map marker and a hint point to it.
- **Removed:** the 2026 button, K, the controller's ◀, "Wake in 2026" in the pause menu, and "Skip" in the 2026 opening. Losing a fight still sends him home.
- The game had no place called a safe house, so the kampung house was our reading. Change `REST` in `pusaka.js` to move the keris.
- He still wears his fighting keris, so there are two for now.
- In software Chromium he walked from the door to the table, took the keris with E, arrived in 2026, drew it again and was back beside the table. The opening was also played through without Skip. All suites passed. Not tried with a controller or on real devices.

## Pak Damar walks home, and bubbles keep clear · 31 December 2026

- **Pak Damar** offers Spar wherever a spar ends, and walks back to his ring by the guards' path finder. Before, he stood still with no offer if he was more than 6 m out. In software Chromium he got home from five spots around the yard.
- **Speech bubbles** move below a place name or a "+6 pitis" message when they would touch it (`busy` in `bubble.js`). Checked with a test for the place name and a picture for the coins. A real mooring and a real arrest were not replayed.
- All suites passed. Not tried on real devices.

## Lamps after sudden jumps · 31 December 2026

- The palace, masjid and towns borrow the jetty's eight lights at night. After a sudden jump two of them could hold the same light, and every frame failed. `lend.js` now makes the old holder give its lights back first. Town lamps that drop out of range also give up their light. New borrowers should call `claim` and `yieldUp`.
- In software Chromium, random evening jumps between nine places broke the old build. The new one made 208 jumps in one run and 152 in another without an error, and the lights at the jetty and kampung ended where they began. All suites passed.

## Touch, text and small looks · 31 December 2026

- **Fights on touch** show one Strike button, not two.
- **Losing a fight** the first time now shows its own line, not "Again."
- **Thoughts and fight tips on a phone** are 16 px on a dark backing. Held sideways, they sit at the bottom, clear of the fighters and buttons.
- **Mak's messages** fit on a phone held sideways, in Malay with Larger text.
- **Splash rings** follow the light (`moonlit` in `stage.js`), so swimming at night no longer draws a bright ring. Splashes from throwing and fishing use it too.
- **The map's zoom buttons** moved to the bottom right, off "1511".
- Old and new builds compared in pictures from software Chromium. All suites passed. Not looked at: an upright phone, throwing and fishing splashes, and real devices.

## Freeze when whistling from the sea · 31 December 2026

- Whistling for the horse while swimming could freeze the picture for good. When the horse was already as close as it could get, `siul.js` gave back an empty route. The route now always holds at least the horse's own spot, so it waits on the shore.
- On the real beach in software Chromium, 34 whistles froze the old build and gave no errors in the new one. A new test in `tests/fast/ride.test.mjs` fails on the old code. All suites passed. Not tried on real devices.

## Bug hunt, first two fixes · 31 December 2026

- **2026 house after Continue:** walls were white and furniture black for anyone who continued a save. The house loads after start-up then, and nobody filled in its 46 pictures. `main.js` now does, before the house can be entered.
- **Race rings and ghosts** were invisible because their two materials in `race.js` lacked `fog: false`. `tests/fast/fog.test.mjs` checks this for every plain material.
- Old and new builds compared in pictures from software Chromium: the study after Continue, and the horse race with its rings and ghost. All suites passed. The ship race uses the same materials but was not looked at. Not tried on real devices.

## Taufik in third person, and trader ships that come and go · 31 December 2026

- **The name:** the owner renamed the 2026 man from Aiman to Taufik. The save still uses the key `aiman`, so old progress loads. Older notes keep the old name.
- **His body** (`taufik.js`): the hero model without the sarong, sash and headcloth. Jeans, short hair and slippers are shaped in code with `sculpt/field.mjs`. He wears slippers only outdoors.
- **The camera** follows him in 2026 and stays out of walls and tall furniture (`airy` in `denah.js`). It goes back to his own eyes when he picks up the keris. Settings has View in 2026: Third person or First person.
- **Weights and bike** now move his whole body.
- **Trader ships** (`voyage` in `traders.js`): one uses Upeh and one Hilir. Each stays about 3 minutes, backs out, sails off, waits about a minute and a half and comes in again. He can trade with it at sea while it waits. Its mooring lines go when it leaves.
- `tests/fast/voyage.test.mjs` checks the whole route for jumps, scraping, running aground and other ships. Pictures from software Chromium were checked. Not tried on real devices.
- Not done: his body does not show muscle and fat from training yet, and he casts no shadow in 2026.

## Shadows, boats and ships · 31 December 2026

- **House shadows:** the shore part shrank the sun's shadow box, so every house shadow vanished until he had walked ten metres. `hours.js` now restores the box, follows him in 4 m steps and moves in whole texels, so edges do not crawl.
- **Small boats** no longer have the sea inside them. `uMoor` in `shading.js` covers the six moored boats nearest to him.
- **Cannons** on the player's ships and the robbers' ships are 1.25 to 1.7 times bigger, because nobody could see them.
- **Docked traders:** one ship lies at Upeh and one at Hilir, with `docked` in `berths.js`. They stay there and cannot be traded with from the sea. Trader ships do not sail in and out yet.
- **Double ships:** a near ship no longer has its rough far model drawn inside it.
- Nakhoda Idris now says that Deraman in Upeh has a ship with no captain.
- Checked in pictures from software Chromium and with all suites. Not tried on real devices.
- **For the owner:** 2026 is in first person, because Aiman has no body in modern clothes yet. Say if you want one built for a third-person view.

## The owner's list after playing · 31 December 2026

- **Crash fixed:** a stone that hit a guard stopped the game, because the guard had no name for his speech bubble. One such error can no longer stop the frame loop.
- **Hilir:** three new house shapes (`dapur`, `tinggi`, `serambi`), a back road (`hilir` in `map.js`), three side lanes, stalls, a hall and 18 more villagers. Muar has four more houses and four more people. People use `house: ["hilir", n]`, where n counts `HOUSES` with `at: "hilir"`, so changing the streets there can move them.
- **2026:** light switches in four rooms and on the porch, a food cover that lifts, and hands on the bar when he lifts or cycles. Moving gets him off.
- **Screen:** health, stamina and Focus are at the top left (`#vitals`), clear of the prompts. The dial, wanted marks and pitis moved below them.
- **Jawi pages** show only the writing. "What does it say?" gives the reading and meaning. What is real and what is invented is in Credits.
- **Quit** is in the pause menu. In a browser it saves and closes the window, or returns to the title if the browser refuses.
- **Jetty:** the barrels and crates at the sea end are gone.
- Each was checked in pictures from software Chromium. Real devices are untested.
- **Lesson:** look at every place and screen before merging. Passing tests missed an empty village and a crash.

## Choice of moves · 31 December 2026

- "Spar" now lets him pick one of up to three moves he has not learned. Winning the lesson keeps it, and the rest stay on offer, so all five can be learned. Old saves keep their throw and sweep.
- **New moves:** a counter after dodging a real blow, a stop kick into a wind-up, and a disarm after a timed block. The arm throw and leg sweep stay.
- **Balance:** `node tests/fast/sim.mjs 80 moves`. No single move made fights trivial. Disarm adds little with the keris drawn, and the sweep adds nothing against two guards. A new player wins 61% against two guards with no move and 88% with all five.
- All suites passed after the merge. The menu was not tried with a controller, the new animations were not looked at, and nobody has played it by hand.
- **For the owner:** the ancestor Damar now knows all five moves from the start.

## Controller tips · 31 December 2026

- The owner saw WASD on the Steam Deck, which runs Windows. The riding, rowing, crouch, dive and lock-up tips always named keys. They now follow the last input used (`teach` in `words.js`), and the controls list names L3 to keep running.
- Prompts change to controller names once the browser reports a standard pad and he uses it. If Steam's desktop layout turns the Deck's buttons into keys, the game cannot tell, so it shows keys.
- Checked with `tests/fast/teach.test.mjs` and all suites. Not tried on the Deck.

## Fire, pairings, capsizing, Camar and Muar · 31 December 2026

- **Fire** (`fire.js`): hits can light a sail, wind feeds it and carries sparks to a ship downwind. Lower the sail or throw water. Fire alone never sinks anyone.
- **Pairings:** rowers with rice, a gunner with cloth and a carpenter with tin all work better. Songket sells cloth for 5% more, and a tengkolok pays 10% more on freight. Simulated trade found no money loop.
- **Capsizing:** a hard turn under full sail, made likely by a full hold, strong wind or damage. A warning comes first. Ship and sampan both recover.
- **Camar:** a small, quick penjajap for 240 pitis from Deraman after the Helang Laut is paid off. Change ships at any jetty.
- **Muar** (`muar.js`): a jetty, eight houses and five people about 880 m past Hilir, selling incense wood. Its place under Melaka and its river route to Pahang are from sources. The people, layout and prices are invented, and it is far closer than the real Muar.
- **Fixed:** saving while a sea chest opens keeps the payout, and dock menu notes no longer vanish at once.
- All suites passed after the merge. Nobody has played it by hand or on a real device. Mooring at Muar with the button is untested, and the chart ends before Muar.
- **For the owner:** both ships share one best time on the island race. Decide whether to split it.

## Hidden shortcuts and documents · 31 December 2026

- **Three shortcuts** (`lorong.js`), each two-way and each with a clue in the world: a loose board under the big kampung house, a cut log at the back of the lock-up, and a loose stake in the palace's west fence. Finds are saved and then marked on the map. The lock-up way closes while a thief is held there.
- **Six documents** (`surat.js`). Quoted: the harbour master's law from Hukum Kanun Melaka, seen through a secondary website and respelled in Jawi by us, and two lines of the Yongle emperor's 1405 poem. Adapted: a raja's letter that borrows the opening of a 1522 Ternate letter. Invented: a trader's letter, a rice count and a repair note. The game says which is which.
- All suites passed after the merge. In Chromium, four chasing guards lost him at each shortcut. Nobody has played it by hand. A Jawi reader should check the spelling, and the Chinese page needs a Chinese font on the device.
- **For the owner:** should guards lock him up when they catch him? Today they send him home, and the way out already works.

## Accessibility · 31 December 2026

- Checked against the basic and intermediate lists at [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com).
- **New settings:** sound captions (`captions.js`, off by default), background sound volume, tap instead of hold (`latch.js`), and vibration on touch or controller. Camera shake starts off when the device asks for less motion.
- **Right by default:** darker backing behind text, shapes as well as colour on the sea dial and in fights, bigger touch buttons, and labels for screen readers.
- Give an important new sound a line in `SAID` in `captions.js`.
- After merging with Codex's movement and appearance work, all suites passed and the game reached its menu without errors. Tap mode on touch, the bigger fight pips, a real screen reader and real devices are untested. Captions sit over the hero on a phone in landscape. The Malay needs a native check.
- **For the owner:** difficulty or game speed options, a field of view setting, auto-walk, a contact for feedback, and whether captions start on.

## Devi’s saddles, hair and face · 31 December 2026

Rolled leather and high backs attach to the spine of the horse or elephant. The seat and stirrup anchors stay put. Hair follows the head, and cheek and jaw changes use the same original vertices as physique and clothing. Checked cancellation, payment, switching ancestors, restoration, both animal rigs and isolated Chromium renders. Try the preview next to walls and check the braid under each headcloth on a phone.

## Movement and Focus · 31 December 2026

Checked the jetty gap at 101 mobility settings. A longer jump changes how far he must walk back to step off. The tests check landing and footing. Reading at the two stands and prayer on the rear mat train Focus. Check contact between the hands and loose sleeves on larger builds.

## Sea · 31 December 2026

- **Ship review:** all five of Codex's points are handled. The clerk offers a lost hunt again or lets him give it up, cargo stops at a full hold, the carpenter mends under way, and the shallow-water warning comes first. The simulated reward curve was left alone.
- **Counters:** the bow gun now hits small boats from about 50 to 110 m, where it used to miss nearly always. A hit turns one away for about 11 seconds without firing. Where it ends up depends on the start, about 40 to 73 m away. Side guns open the lancaran sooner. Each has one cue.
- **Wreck** (`wreck.js`): west of the middle island. The hold takes more breath than he has. After he looks into the hatch, Pak Damar offers breath practice, which raises 15 seconds to 50. The chest pays 120 pitis once.
- **Currents** (`current.js`): up to 0.8 m/s, shown as streaks on the water and arrows on the chart.
- All suites passed after the merge. The bow gun test only held for one random start, so it now checks three. Nobody has sailed a full voyage by hand or tried it on a real device.
- **For the owner:** a great voyage can pay about 1,400 pitis, nearly every upgrade at once. Decide whether to cap it.

## fight.js split · 31 December 2026

- The largest function went from 967 lines to 43, and `fight.js` from 1,038 lines to 263. It keeps loading, guards, the frame update and the public `fight` object.
- The rest is in `foes.js` (enemy records and `MEN`), `blows.js`, `bout.js` (entering, leaving, Try again), `moves.js`, `rival.js` (enemy brain), `spirit.js` (power spike), `gauge.js` (HUD), `lesson.js` and `thugs.js`.
- Computer-played fights gave the same results before and after. `tests/fast/sim.test.mjs` pins four fights, so update its expected values after an intended balance or pose change. All suites passed after the merge. Nobody has played it by hand.

## Settings and look · 31 December 2026

- **Settings:** camera shake on or off (`taste.shake`), text size Normal, Large or Larger (`text.js`), and Change keys (`keys.js`). Choosing a key that is taken swaps the two. Hints and prompts show the new keys. Change keys is hidden on touch devices.
- `keys.js` turns the pressed key into the game's usual code, so other files keep reading `KeyL` and so on. Put new font sizes in a stylesheet, because `text.js` misses inline ones.
- **Echo:** hits, footsteps and landings echo in the palace and the masjid. Attack cues get no echo and cut off any that is still ringing.
- **Light:** low mist on the water from about 04:00 to 07:00, and far hills in layers at dusk, three on PC and Deck and one on the phone. No clear frame cost in software Chromium, but the readings were noisy.
- After merging, the fast and full Node suites, the touch test, market smoke and reference pictures all passed. Nobody has heard the echo or used a real device. The Malay strings need a native check. The small walking bob in 2026 ignores the shake setting.
- To run the Python tests in the cloud container, put a Python environment with Playwright and `/opt/pw-browsers` on the PATH.

## Fights · 31 December 2026

- **Warning:** a red mark at the screen edge and a sound from that side when an enemy he cannot see starts to swing.
- **Health bar:** a pale strip shows what the last hit cost, then drains. Once per fight, a blow that should finish him leaves him at 4% with 1.2 seconds of safety.
- **Controls:** a strike pressed in the last 0.1 seconds of a dodge now counts. Fights read `taste.shake`, and the setting itself comes with the settings part.
- **Power spike:** three timed blocks in real land fights let him call the ancestor. Enemies back off for ten seconds, and the countdown warns in the last two.
- **Hard counters on land:** sidestep the spear, time a block against fists, and answer a parang after it misses. Each gives one cue the first time.
- **Balance:** `npm run fights` plays seeded fights as a perfect, a new and a button-mashing player. Hammering strike used to win 98 to 100% of every fight. A warded strike now knocks him back, and guards ward 65% of the time. Hammering wins 65% against a spear guard and 50% against two guards. A new player now wins 58% against two guards, down from 95%.
- Checked with the fast suite and staged pictures. The gold outline, the last-two-seconds flash and the two-fist combo were not seen in a picture. Nobody has played it by hand, heard the cue or tried it on a real device.

## Masjid and palace rooms split · 31 December 2026

- `masjid.js` and `rooms.js` each had one function of over 800 lines. The longest function there is now about 126 lines, moved unchanged. Nothing should look or play differently.
- The new files are `mason.js`, `prayer.js`, `courtyard.js` and `jemaah.js` for the masjid, and `floorplan.js`, `furniture.js`, `walls.js`, `chambers.js` and `beams.js` for the palace.
- `tests/fast/masjid.test.mjs` and `rooms.test.mjs` pin the geometry. Update their expected values after an intended change. The before and after pictures matched. Nobody has played it by hand.

## Devi’s new shapes · 31 December 2026

Choose Shirt cut for a loose baju (18 pitis) or Headcloth fold for a tengkolok (16). Both are per ancestor. Checked purchases, save round trips, the four rigs and exact restoration at three build settings. The first render showed Som’s bun deforming. The separate headpiece fixed that. Check sleeve contact during combat and mounted poses in play.

## Yard workouts · 31 December 2026

Aiman can tap or hold the action at the weights and stationary bike. Only finished movements count. The existing 2026 marker stores progress while normal saves are suspended. The fast workout case, touch smoke test, build and isolated equipment render passed.

## Design briefs · 31 December 2026

Posted the clothing and training briefs in INBOX.md. Checked both against the shop, physique and training code. Documentation only. Gameplay checks are pending implementation.

## Market reset and verification · 30 December 2026

- Market Start over stops autosaving before clearing the saved game. In Chromium, an ordinary reload kept a saved job and 789 pitis. Start over then cleared both across two loads and preserved sensitivity and invert.
- The default test command now discovers all Node tests and runs the jetty touch, market smoke and reference-view checks. All 229 Node tests passed, including the 100,000-input parkour check. Mobile touch and market smoke passed, and the opening and pier matched their reference images.
- The README covers both game routes. The separate ship review in INBOX.md reproduces a stuck hired hunt, cargo overflow and the carpenter’s repair restriction.

## Ghost races · 30 December 2026

- Ride the horse near the palace road junction for the Bunga Raya circuit, or take the Helang Laut out from Upeh for the island circuit. Start the race and follow the arrow and numbered gates. It is timed from the first circle to the return.
- Each course saves the quickest run. The blue ghost follows that route on the next attempt, with a signed time gap in seconds. Cancelling, dismounting or leaving the helm preserves the last best.
- Checked ordered gates, faster-only saves, the live gap and route depth in the fast suite. Software Chromium checked the helm action and replay in the main game and rendered both ghost models in an isolated scene. Both courses await a full hand-played run.

## A growing reward and rare finds at sea · 30 December 2026

- The harbour master pays for robber boats beaten: 8 pitis for the first on a voyage, then 11, 15, 20 and more. The black lancaran counts as three. The sum waits under the dial. Tying up at a jetty pays it out. Losing the ship loses it.
- After a win, the next robbers come in 75 to 150 seconds, and in greater numbers the longer he stays out.
- A floating chest takes a moment to open. About 1 in 20 holds something rare, more often on the lancaran, and never more than 14 in a row hold nothing special. There are seven: three sails, a flag, a hull paint, a keris hilt and a sheath. They cannot be bought. After all seven, the rare chest holds 100 pitis.
- Checked with `tests/fast/battle.test.mjs` and on a phone-sized screen in software Chromium. The amounts are guesses until someone plays.

## Try again after a lost fight · 30 December 2026

- The first lost fight still wakes him in 2026. After that, Try again puts him back at the start of the same fight at once, with every enemy at full strength. Give up wakes him in 2026. It works with guards, thugs, Pak Damar and the robbers' deck.
- A card shows how much the enemy had left and his best try so far. The numbers are the enemy's real strength.
- Fixed on the way: since fighting was added, an enemy stood idle after the first hit. He showed no guard, no wind-up and no fall. Now the blow that is coming can be seen, so fights may feel different.
- Checked with `tests/fast/fight.test.mjs` and `battle.test.mjs`, and on a phone-sized screen in software Chromium.

## Sea fights · 30 December 2026

- After a while at sea, robbers come: one to three small boats, or a black lancaran. The lookout calls where they are, red marks show on the dial, and each has a bar above it.
- Look left or right to aim the guns on that side, or ahead for the bow gun. Orange dots show where the shots will land. Fire with J, Space, a click, R2 or the gun button. When he is not looking around himself, the view stays on the nearest robber.
- Small boats sink and leave cargo and coins floating. Sail over them to pick them up. If he stops with cargo aboard, a boat comes alongside and steals some. Sinking it gives the cargo back.
- The black lancaran gives up when badly hit. Pull alongside, cross the plank and beat three men on her deck, one with a parang. Then take her cargo.
- If the hull fails, they take part of the cargo and a third of his money, up to 40 pitis, and leave. Nobody dies. Near a jetty they turn back.
- The harbour clerk pays for one robber hunt a day. A gold mark on the dial points to the island. More guns, a master gunner and a pilot can now be bought.
- Files: `guns.js` (balls, aiming), `raiders.js` (how they sail and fight), `battle.js` (when they come, winning, losing), `boarding.js` and `decks.js` (the deck fight). `dust.js` now has smoke, flashes and splinters.
- Checked with `tests/fast/battle.test.mjs`, by a bot that played one full voyage in software Chromium, and in pictures by day and dusk. The balance comes from simulated fights. Nobody has played it by hand, and the sounds have not been heard.

## Trade, crew and a better ship · 30 December 2026

- Harbour clerks stand on the jetties in Upeh and Hilir. Talk to one, or use Trade at the helm, to buy and sell, carry cargo for pay, hire crew and mend the hull. If the ship is somewhere else, he sends for her.
- The seven anchored ships are real ships up close and trade too. Come alongside slowly. Java sells rice, nutmeg and cloves, Cambay sells cloth, China sells porcelain. Each wants other things, and the list says where each cargo is cheap and wanted. Selling a lot in one place lowers the price for a while.
- Deraman the boatbuilder lends him the ship. He owes 120 pitis and can pay a little at a time. Deraman sells a deeper hold, bigger sails and thicker planks, and paints sails, hull and flag. Paint is free once she is paid for.
- Files: `trade.js` (prices and cargo, no drawing), `dock.js` (the lists), `traders.js` (the anchored ships). Cargo shows on deck. Everything is saved.
- Checked with `tests/fast/trade.test.mjs` and `kapal.test.mjs`, and on a phone-sized screen in software Chromium. Prices have only been balanced by calculation.

## His own ship, the Helang Laut · 30 December 2026

- A 22 m lancaran with two sails, two rudders, 14 rowers, bronze guns and lanterns lies at a new jetty in Upeh. Hilir has a jetty too. Walk aboard over the plank, stand at the back and take the helm.
- W and S or the stick call for the oars, A and D steer, F or its button raises the sails. The dial shows the wind and the angle where the sails do nothing. Within 30 m of a jetty he can moor. Elsewhere he drops anchor, walks the deck, dives off and climbs back up.
- Files: `vessel.js` (shapes), `hulls.js` (drawing), `float.js` (sailing, waves, running aground), `rowers.js` (the crew at the oars), `kapal.js` (the ship in the game), `berths.js` (jetties), `dial.js`. The ship is saved.
- Fixed on the way: since 29 December, climbing onto a wall or out of the water stopped with an error. `tests/fast/climb.test.mjs` covers it.
- Checked with `tests/fast/ship.test.mjs` and `kapal.test.mjs`, and in software Chromium by day, dusk and night, with phone buttons. Not tried on a real phone, controller or Deck.

## A sail on the sampan · 30 December 2026

- In the sampan, F, Y or its button raises the sail. Wind from behind or the side is fast, about three times rowing. Straight into it goes nowhere, so he has to zigzag. The flag on the mast shows where the wind blows.
- Nakhoda Rahim in Upeh and Pak Teh in Hilir each pay 16 pitis to carry cargo across. The sampan must be within 130 m when he delivers. If it is far away when he takes a cargo, it is brought to the nearest water.
- Checked in software Chromium at sea by day. The cargo is covered by `tests/fast/sail.test.mjs`. Nobody has sailed a full run by hand.

## Jawi to read · 30 December 2026

Stand by the money changer or Nakhoda Rahim in Upeh, the palace scribe or Imam Yusuf, and Read. The coin's words come from real pitis. The sea-law ranks come from Undang-Undang Laut Melaka, shortened. The cargo list is made up, and the page says so. The spelling has not been checked by a Jawi reader.

## Strength, Stamina, Focus and his body · 30 December 2026

- Ordinary play trains him: running, swimming and sepak raga for Stamina, fighting, climbing, rowing and work for Strength, sitting, fishing and late blocks for Focus. Repeating one thing all day gives less and less. Fish helps strength grow.
- Focus (V, L2 or its button) slows a fight down until it runs out.
- His muscle and belly change with it, under his clothes too. `physique.js` moves the model's points, so animations and dyed cloth still fit. Each ancestor has their own body and shares Focus.
- Pause, then Body, shows the numbers and what raises them.

## Windows app, first test build · 30 December 2026

`desktop/` wraps the built game with Electron. It has its own `package.json`, so the website build does not download Electron. The start screen shows Quit there. The builds are not in Git.

## Cloth shop, asset rights and control fixes · 30 December 2026

- Devi in Upeh sells clothes, keris fittings and cloth for the animals, for pitis. Moving through the list shows each one on him. `shop.js` holds the wares, `dye.js` repaints the cloth and keeps its folds, `panel.js` is the list that the shop and the menus share.
- `jetty/RIGHTS.md` says what may be sold. The start screen has Credits.
- Holding L now blocks. Keys pressed while the map is open no longer act after it closes. Ladders and stepping into the sampan no longer offer Sprint. The app's icons and manifest are saved for offline play.
- Seen while testing, not fixed: Cik Melor in Upeh has dark patches on one sleeve.

## Menus, hints and saving · 30 December 2026

- Start screen, pause (Esc, the Menu button, or the pause button), settings and a controls list. Everything works with keys, mouse, touch or a controller. `menu.js`.
- On a controller, View now opens the map, Menu pauses and ◀ wakes him in 2026.
- Sound has a volume. Look speed, inverted look and hints are new settings. They live in `taste.js`. The map is only a map again.
- Hints appear one at a time, for the controls in use, and stop once he has done it. `hints.js`.
- The game saves itself: place, time, money, health, who holds the keris, what is in his hand, the horse, the elephant and the sampan. `save.js`. A new part can add `keep()` and `recall(saved)` to save its own things.
- Checked in software Chromium: save and load in Upeh, as Mak Som, and in the sampan. Not tried on a real phone, controller or Deck.
## Repository audit 01

Reviewed 184a074 in [audit01.md](audit01.md). Build, 36 fast checks, touch and market views passed. All top-level Node tests together gave 128 passes and five parkour failures. Additional probes reproduced keyboard blocking, map input and market reset defects. Documentation only.

## Shared sums, and tests for fighting and riding · 29 December 2026

- `wrap`, `ss`, `mix` and `ease` were copied across 31 files in `jetty/src`. They now live in `sums.js`. A recorded fight and ride came out identical before and after, to the last digit.
- `tests/fast/field.mjs` loads any part with the real models and moves in Node, without drawing. `fight.test.mjs` and `ride.test.mjs` use it: combos, blocks, dodges, the bout with Pak Damar, the thugs, both mounts, a wall, steering, the hop and the whistle.
- `npm run test:fast` has 36 tests and takes about 3 seconds. The build and 6 jetty tests pass, and the full game started in software Chromium without errors. Guards, thieves, fishing and swimming have no fast tests yet.

## Phone controls the owner asked for · 29 December 2026

- **Camera:** it swings behind him 1.5 s after the last look while he runs or swims, and 0.6 s after on a mount, with the old game's numbers. See `behind` in `jetty/src/camera.js`. Not in fights, jumps, or towards the camera.
- **Landscape:** tapping Play goes full screen and locks landscape (`wide.js`). The installed app asks for landscape too. Held upright, the game pauses behind a sign, with a button to play upright anyway.
- **Map:** drag, pinch, wheel, + and −, and a find-me button (C, or R3). On a controller the sticks move it and the triggers zoom.
- **Buttons:** icons from `icons.js`. Unusual actions such as Accuse and Buy keep a word. Every button keeps its name in `aria-label`. A label missing from `icons.js` shows as a word.
- 23 fast tests, 6 jetty tests, the touch bench and the build pass. In an emulated phone, real touches ran him sideways, dragged and pinched the map and started the game in landscape. Not tried on a real phone, an iPhone or a controller.
- The owner's installed app did not turn on a tap and needed a reinstall. The lock now runs even if full screen is refused, and up to five taps try again (`tests/fast/wide.test.mjs`). The cause on the phone was not confirmed.

## The thumbstick stays put · 29 December 2026

- The owner reported that the stick followed the thumb while running. It now stays where the thumb landed until it lifts. The knob stops at the edge and he keeps running. `tests/fast/stick.test.mjs` covers it. Not tried on a real phone.

## Tok's porch and yard · 29 December 2026

- Tok's front door opens. Aiman can stand on the porch, go down the steps and walk the fenced yard in light rain, with neighbouring houses and the KL skyline around him, and go back in. There are eight things to look at (`jetty/src/yard.js`, `denah.js`).
- The yard draws 40 to 122 calls and 0.07 to 0.19 million triangles, less than the study. The study with its door shut is unchanged, pixel for pixel.
- Keyboard, touch and a simulated gamepad walked to the gate and back in software Chromium. Not tried on a real device. Details are in INBOX.md.

## Performance profiles · 29 December 2026

- Phone, Steam Deck and PC profiles in `jetty/src/profile.js`, picked by the graphics chip and touch, or on the map. Deck is what the game drew before. Phones draw about a third fewer triangles. PC has larger shadow maps, sharper reflections and more detail further away.
- 17 fast tests and the build pass. Compared renders of the jetty, beach and kampung in software Chromium. Not measured on real devices.

## The rest of Tok's house · 29 December 2026

- The study door opens. Aiman can walk through the living room, the kitchen and Tok's bedroom, look at eight things there and come back. The front door stays shut (`jetty/src/tok.js`, `denah.js`).
- The house is now in Kampung Baru. The windows show the Twin Towers, KL Tower and Merdeka 118 over zinc roofs. Drawing the keris still brings back old Melaka.
- Keyboard, touch and a simulated gamepad walked the whole house in software Chromium. The trip to 1511 and back was played with the keyboard. Not tried on a real device. Costs are in INBOX.md.

## Day and night cycle · 29 December 2026

- 1511 now runs through evening, night, morning, day and sunset in 48 real minutes. The map button changes it to 24 or 12 minutes, or freezes it. Rest, sleep and the watched sunset still work and set the clock.
- `tests/fast/cycle.test.mjs` covers the order, the length, frozen time, following sleep and waiting for a fight. The 11 fast tests, the 6 jetty tests, the touch bench and the build pass. Reviewed renders of a full day on the beach. The jetty run was cut off after noon by its time limit.
- Not tried on a phone, a real graphics card or a controller.

## Fast jetty controls tests · 29 December 2026

- Jump and Sprint disappear while seated and return on standing. Sitting cancels a held sprint. Get up, Space, gamepad A and moving away still work. The daytime sunset choice remains. Combat shows Strike once.
- `npm run test:fast` runs Node, jsdom and seeded fast-check cases without rebuilding or starting WebGL. The first run reproduced the bench bug. All seven checks now pass. `npm test` runs these first.
- `npm run test:touch` passed in mobile Chromium at 390 × 844. The browser uses the same bench fixture with the actual page HTML and CSS. Reviewed the standing and seated layouts. No physical device was tested.
- `npm run build` and `node --test tests/jetty.test.mjs` passed. A separate attempt to start the entire 3D world in software Chromium timed out. The old `tests/parkour.test.mjs` already failed five cases at a9207c5 and remains outside the configured suite.
- Market checks now move the player with `debug.poseAt` in 18 places, keeping explicit render calls and all assertions. The previous `npm test` passed 127 Node checks then timed out on Help. A retry with fewer renders reached the counter and timed out. With a 90 s allowance for desktop Chromium, `python tests/smoke.py` passed in 6 min 51 s with no errors or remote requests. Market reference screenshots were not rerun.

## Living water and a golden sunset · 29 December 2026

- The sea has a low swell, and clear shallows that go from sand to turquoise to deep blue. Foam fronts roll in and break on the beach, and the sun glints on the waves (`sea.js`, `swell.js`). The river is murky and calm, and mixes into the sea at its mouth.
- The sampan leaves a foam wake and rocks with the waves, and so do the moored boats and he when he swims (`wake.js`, `lift.js`).
- A sunset hour sits between day and evening. He can rest until then, or sit on a bench by day and watch the sun go down over the strait in 14 seconds.
- Waves can be heard near the shore. Sea sounds and jetty creaks no longer follow him into the jungle.
- The misty evening on the jetty is unchanged, pixel for pixel.
- Checked in stills and by scripts. Not seen moving on a real screen.

## Melaka, 2 km across · 29 December 2026

- The map grew from 147 × 208 m to 2 × 2 km around the old one. New places: the Melaka River, Upeh, Bunga Raya, the rice fields, Bukit Cina, Hilir, the jungle and three islands (`jetty/src/map.js`, `country.js`, `towns.js`, `wilds.js`).
- 47 named people live there with their own work and lines, in English and Malay (`townsfolk.js`). The market sells real goods and buys what he catches and picks.
- Work he can join: planting, pounding rice, splitting wood, turning drying fish. Seats, five new beds, a rod on the bridge, wild fruit under the trees.
- A drawn map (Tab) shows him, the horse and the sampan, and stops the game while it is open. T whistles for the horse, which finds its own way to him from out of sight.
- Place names appear when he arrives, and Aiman has a thought about each place in his own time.
- Night thugs also work the new roads. Guards stay in the old town.
- Fixed on the way: far trees stayed in full detail if he stood still after loading. The controller's Start button opened and closed the map in one press. The palace road was too steep for the horse. He could not step out of the sampan at gentle shores.
- Played by scripts only. The details, costs and what was not tried are in INBOX.md.

## He becomes whoever holds the keris · 28 December 2026

- Next to Pak Damar, Mak Som or Hang Wan he can hand over the keris (H). A flash, and he looks at the person he just was from the other one's eyes, in their body (`jetty/src/heir.js`). The one left behind stays there, confused, and can be given the keris back.
- Pak Damar knows every silat move, hits harder and takes about half the damage, but tires sooner. Guards leave Hang Wan alone whatever he does, and the dock thugs avoid him. Nobody minds Mak Som's stall while he is her, so the fruit is free, but she tires fastest.
- He stays that person when he goes to 2026 and back, rides, fights and fishes.
- The new body copies the hero's skeleton each frame, so every move works without new animation. Things held in the hand can sit a few centimetres off on Mak Som, who is shorter.
- The villagers who are only ashore, and the 2026 house for returning players, now load just after the start. Opening the game takes 8.2 s against 7.9 s before tonight, without a graphics card.
- Fixed on the way: the depth pass and the mirrors switched everything they had hidden back on, including lawns and the fishing float that should stay hidden. The jetty in the evening now draws 3.57M triangles (3.59M before the fix).

## Speed on the horse, and birds · 28 December 2026

- The horse now gallops at 9.8 m/s (it was 7.6). From a trot to a gallop the view widens and drops, everything but horse and rider blurs in the direction it moves (`pRush` in `post.js`), hooves throw up dust or water (`dust.js`) and wind rises. None of it runs when he stands or walks.
- Hens flap out of the way, people jump aside and shout.
- Five flocks of egrets by day (`birds.js`). They walk, take off when he comes near, circle and land again.
- Leaves between the camera and him fade, so plants never hide him.
- Compared in stills at 1.9 and 9.8 m/s. Never seen moving on a real screen, and nobody has heard the wind.

## Fishing, cooking and sepak raga · 28 December 2026

- Fishing from the jetty (`jetty/src/fish.js`): three rods lean against the posts. Cast, pull when the float goes under, hold to reel in and let go when the fish runs. Mackerel, needlefish, sea bass and stingray, weighed in kati, with his heaviest remembered. Mak Dara buys them.
- Grilling at the kampung fire (`cook.js`): hold a fish, a dried fish or bananas over the flame and take it off when it turns golden. Good food restores more and keeps him going for two and a half minutes. He can share it with anyone, which earns trust.
- He can pick bananas from the trees and knock coconuts down with a stone: aim at them from about nine steps away. Durians lie by the palace path. A melaka tree stands in the kampung with its sour fruit.
- Sepak raga by the palace path (`raga.js`): two boys, Leman and Uda, pass a rattan ball. He can join and kick as the ring on the ground closes. His best count is remembered.
- Played by a script, with good and bad timing, and with touch on an emulated phone. Not tried by a person, on a real phone or with a controller. Nobody has listened to the new sounds.

## Plants, grass and ground · 28 December 2026

- New plants in `jetty/src/plants.js`: banana (some with fruit), coconut, areca palm, ixora, hibiscus, taro, pandan, lemongrass and tall grass. All grew in Melaka by 1511. Light passes through the leaves, they sway, and they fade when the camera is inside one.
- A lawn follows the player and grows only where the ground is green, in the kampung, on the palace hill and around the mosque. It bends away from his feet.
- The paths use a photo of packed earth. The old ground looked like woven matting by day.
- Far shapes: scattered plants, ferns and lanterns are sorted by distance (`outlook` in `lean.js`), by day and also in the evening once he is ashore. Kampung in the evening 3.48M triangles, by day 3.3M; the heaviest view is 4.2M, towards the sea by day. The jetty in the evening is unchanged.
- Fixed two broken people: Mak Som (and Dang Sari at the palace) had no skin around the eyes and a torn sleeve, the steward had holes in his face and neck. Rainbow-coloured junk in ten clothing textures made some sleeves black.

## Fighting · 28 December 2026

- Silat with bare hands or with the keris: J or the left mouse button strikes in chains of three, L or the right button blocks, Space dodges, Z draws the keris. On a phone the two round buttons become Strike and Dodge. A block in the last quarter second opens the other man, and the next strike throws him.
- He has health now, shown as a red bar. Food and sleep bring it back; by itself it only returns to half. If he falls, the keris slips from his hand and he wakes in 2026. Drawing it again puts him back at home in 1511.
- The Sultan's guards fight back with spears when he fights. If he doesn't, they arrest him as before. Beaten guards get up after about 25 seconds.
- Pak Damar teaches silat in a roped ring in the kampung's south-west corner (x -24, z -55). Three bouts teach the throw, the sweep and the keris.
- Two dock thugs sometimes ask for five pitis when he has money. He can pay, walk away or fight.
- The keris on his belt is now the one from 2026.
- See `jetty/src/fight.js`, `silat.js` (poses) and `blade.js`. Played by a script through 30 bouts with the teacher, fights with four guards and all three endings with the thugs. Not tried by a person, on a phone, a controller or a graphics card, and nobody has listened to the sound.

## A clear day · 28 December 2026

- Sleeping now leads to a clear day with a blue sky, sunlight, shadows under the palms and a long view: the ship, the sea and the palace over the kampung. Dawn, evening and night can still be chosen at the bed.
- The sky is a photograph (63 KB, loaded when he goes to sleep). See `jetty/src/hours.js`. Far-off buildings use lighter shapes by day (`outlook` in `lean.js`).
- The jetty by day costs 3.86M triangles against 3.79M in the evening. The heaviest view measured is 4.0M, from the hill towards the sea.
- The misty evening is pixel for pixel the same in the still view.

## The man from 2026 · 28 December 2026

- A new player starts in 2026, in first person, in a grandfather's house in Melaka on a rainy night. He reads his mother's messages, unwraps a keris and holds a button to draw it. The years run back to 1511 with the names of his forefathers. Things in the room vanish when the year passes the time they were made, and the city outside shrinks to the old town, the fort and the sailing ships. Letting go slides the blade back.
- He wakes on the jetty in third person. K, the 2026 button or the controller's View button takes him back. 1511 waits while he is away.
- In 1511 he has short thoughts about places and people he knows from school, once each. They were checked against sources: the fort built from mosque and tomb stones, the palace museum, the replica ship and what "Si Kitol" means today.
- Later visits start on the jetty. The opening can be skipped.
- The jetty at evening is pixel for pixel the same and costs the same. Loading takes a little longer (8.3 to 9.9 seconds in the software test).
- Tried with a keyboard and an emulated phone with touch. Not tried on a real phone, controller or graphics card, and nobody has listened to the sound.

## Installable and offline · 26 December 2026

- The game has an icon, an Install button and a saved copy, so the jetty and the market open with no internet. Online it always opens the newest version. See `jetty/app/sw.js` and `jetty/src/install.js`. `node jetty/app/icon.mjs` redraws the icon.
- Tried in Chromium with the server stopped, with an update cut off halfway and with a full update. Not tried on a real phone.

## True shapes everywhere · 25 December 2026

- What is drawn and what is solid now match in the kampung, the palace and its yard, the masjid, the jetty and the sampan. Every roof, palm, fence and well has its real shape and height. Plants, washing and nets don't stop him.
- The unseen walls are gone. The land ends at rock bluffs and the sea at a bamboo weir. See `jetty/src/rocks.js` and `shapes.js`.
- Not tried on a real graphics card, phone or controller.
## Falling and climbing · 25 December 2026

- He can jump or walk off any edge, land, roll, splash or dive, and climb back up onto the jetty from sand or water.
- He climbs walls, posts, palms, roofs and the ship's hull, rigging and masts up to the crow's nests. The masjid is the exception.
- See `jetty/src/parkour.js`, `climb.js`, `hull.js` and the ship's shapes in `ship.js`. Not tried on a real phone, controller or graphics card.

## Hands and sleep · 25 December 2026

- He picks up stones, coconuts, fruit, fish and pots, carries them in his hand, puts them down and throws them. They bounce, break or splash. People who are hit complain, and guards go to look at a noise. See `jetty/src/hands.js` and `goods.js`.
- He eats, drinks from coconuts, jars and the palace well, and buys or steals from two sellers. All of it raises his energy.
- He sleeps in the kampung, on the ship and in the palace's sleeping houses, and wakes in the morning, evening or night. See `jetty/src/rest.js` and `hours.js`.
- Not tried on a real graphics card, phone or controller.

## Controls, speech and a quieter jetty · f911221

- The joystick appears under the left thumb: a small push walks, a full push runs. Sprint is a button, Shift, or R2, and uses `hero.energy`. See `jetty/src/touch.js` and `player.js`.
- Jump is always there. Other buttons appear only when there is something to do. The Turun and Talk buttons are gone.
- People speak in a small bubble over their heads, one at a time. See `jetty/src/bubble.js`.
- About five people are on the jetty. Three sellers moved to the kampung, where thieves still find them.
- Tried in an emulated phone both ways up, with a keyboard and a simulated gamepad. Not tried on a real phone or controller.

## The palace household · ada6579

- Ten people cook, carry, eat, wash, weave, sweep and sleep in a yard behind the palace, through a repeating four-minute day. He gets there by the west side of the palace or by the back door. See `jetty/src/household.js` and `chores.js`.
- Four spear guards stand at the outer gate and the front steps. They watch him, talk, and point him out when he is hunted. See `jetty/src/sentry.js`.
- The jetty costs the same as before. Not tried on a real graphics card, phone or controller.

## Rooms in the palace · 2fb782b

- The ends of the hall are now a meeting room, a nobat room, a library, a treasury and the Sultan's private rooms, with four new people. See `jetty/src/rooms.js`.
- A ladder in the nobat room leads to a loft and beams above the throne hall, where he can crouch and drop down. The treasury and private rooms raise the wanted level after a warning. A back door leads to the household's yard.
- Only the rooms the camera can see are drawn. The jetty costs the same as before. Not tried on a real graphics card, phone or controller.

## The masjid in the new game · 25 December 2026

- A timber masjid west of the kampung, in `jetty/src/masjid.js`: a square hall on a laterite base, a three-tier roof, barred windows, a serambi with the beduk, a mihrab and mimbar, a washing pool and well, a walled yard and a gate.
- The menara can be climbed by its stair to a lookout 9 m up.
- Seven men read, sweep, rest or talk. When the beduk sounds they walk in and pray in rows. The poses are in `jetty/src/devout.js`.
- The opening jetty view costs the same with and without it.

## Guards and wanted levels · 36c065e

- Four of the Sultan's guards patrol the jetty and the kampung. Repeated barging, the palace roof and the throne raise a wanted level of 1 to 3, shown as small keris. He escapes by getting out of sight or out of reach. See `jetty/src/wanted.js` and `guards.js`.
- Raja Mendeliar, a merchant on the jetty, pays for the rumours Si Kitol tells. See `jetty/src/folk.js`.
- Taking the horse brings a warning and then a chase. Taking the elephant brings all the guards, and two block the ways out. A rider is caught when he stops. Not tried on a real graphics card, phone or controller.

## The Istana Melaka · 023e72e

- A seven-tier palace, 74 m wide, on a hill behind the kampung, with a path, gate, forecourt, front steps and a great hall with a throne and four people. See `jetty/src/istana.js` and the palace note in INBOX.md.
- The jetty costs the same as before. Not tried on a real graphics card, phone or controller.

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

## The Third Shot · 1fa3349 · 17 December 2026

- Codex built the playable opening in 930ac48 while Claude implemented OPEN-02 in 8c9b1f3. Merged the crowd, aligned the strike locations and clock, then added shoulder, elbow and waist motion. The market remains the default.
- Passed `npm test` with 16 Node tests and the Chromium smoke test using software WebGL. The keyboard route freed the sampan at 2.23 s and took the orders at 9.66 s using ordinary walk speed. Checked all four outcomes in logic tests, with replay, reset, help pause and a simulated standard controller in the browser. The offline test saw no errors or external requests.
- Two initial smoke assertions were corrected. The fixed HUD elements are visible inside a zero-height container. The boat returns to a bobbing level of −1.34 ± 0.053. Tests now check the visible objective and the full return range.
- Inspected 1280 × 800 and 390 × 844 renders. Separated overlapping objective markers and cleared old captions on the ending card. A separate touch emulation check tapped start, cut, retry and return after positioning the player near the boat. Physical controls, sound quality and frame rates on the Steam Deck remain unverified.

## Answering signal · c98a7ec

- The original keyboard route could interrupt the first knock before the player learned who was aboard. Identify the sister immediately. If both tasks finish early, repeat the family rhythm from the vacated berth. Late rescues retain the full outcome without a partial signal.
- Passed 20 Node tests and the Chromium smoke test. Verified the caption at the pier on a 390 × 844 render. After a final wording change to the third-shot warning, all nine story tests passed again. The new optional quay source uses the existing knock until OPEN-04 is integrated.

## Third shot payoff · 362299a

Claude added a directional cue, loose rope, wake, wreckage, a distinct quay knock and automated coverage. Codex reviewed the cue facing away and back at phone size and compared early rescue, no rescue and a cut at 20.999 seconds. The first second of spray obscures some wreckage. All 33 Node tests and Chromium smoke checks passed. Audio timbre has not been judged by ear. No physical phone or Deck test.

## Polish batch · Claude lead · 17 December 2026

- **Captions:** cannon, splashes, the pier hit, the rope parting and both knock signals are captioned above the subtitle line, on the story clock. The third shot's caption says whether it hit empty water or the covered sampan. They show with sound off. C or the guide toggles them, and the choice is remembered.
- **Endings found:** the ending card shows found and unfound endings, the count, and a nudge towards an untried choice that never names the result. Blocked storage falls back to the session.
- **Wreckage:** planks are larger, every fourth piece is a reed-mat panel, and the third shot's spray fades 1.7 times faster. The berth reads within about 2 s from the quay.
- **Particle budgets:** Balanced and Low draw 60% and 38% of the volley particles, following manual and automatic quality. At the third shot that is 1004, 603 and 382 particles. Software WebGL took about 1 s a frame at every budget, so the real GPU benefit is unmeasured.
- **Ending card controls:** controller A plays again and B returns to the market. Keyboard V and R work too. The buttons show their keys, which hide on touch, and touch buttons are at least 46 px tall.
- **Checks:** 41 Node tests and the Chromium smoke test pass, covering captions with sound off, the toggle, the endings count and hint, controller and keyboard on the ending card, and a phone tap with no network requests. I inspected 1280 × 800 and 390 × 844 renders.

## Land west of the market · 17 December 2026

- About 75 × 95 m of terrain west of the town, inside the island ring. Far smaller than the old game's 8 × 8 km map.
- A boardwalk leads from the west walkway at z −5.5, where one back-row house was removed, to a path up a hill. A stylised raised istana stands on the hilltop.
- A three-tier mosque sits on a levelled pad, and a narrow river reaches the bay with a footbridge across it. About 70 trees are scattered over the land.
- Walking follows the ground height. Slopes over 0.72, water and the river are not walkable. The free camera reaches the land.
- The market is unchanged: random draws are preserved with `discard()`, and the opening and pier views are pixel-identical to the previous main.
- Cost: 18 more meshes and about 7% more triangles. In software WebGL the opening view costs the same and the overlook about 10% more.
- Checks: 47 Node tests and the Chromium smoke test pass, including walking from the market to the palace stairs, the mosque and across the bridge.
- Unverified: performance on the Deck, and historical review of the buildings.

## Istana and masjid ported from the old game · 17 December 2026

- The istana follows `scripts/blender/istana.py` from the old game, at 0.6 scale: a stilted hall of 17 bays on stone footings, with bay walls, windows, carved panels and gold trim. It has two-tier wing roofs, a three-tier central roof with lattice bands and a gold crown, and gable ends with crossed horns and glass roundels. In front are the serambi, the anjung porch with its own two-tier gable, and the grand stair with gold rails. The inner palace behind the hall is not ported.
- The masjid follows `scripts/blender/masjid.py`, at 0.7 scale. The hall stands on a laterite plinth, with barred windows, doors, a serambi under a lean-to roof and front steps. It has a three-tier hipped roof with lattice clerestories and a clay finial, and a mihrab projection with its own roof. The compound has a beduk pavilion and drum, an ablution pool, a well, a laterite wall and roofed gate, graves with headstones, royal tombs under a cungkup, and frangipani. The interior (soko guru, mimbar, mats, lamps) is not ported.
- To fit them, the hill is now oval with a 9 m plateau at (−66, −26), and the compound stands on a square pad at (−60, 16) with its gate facing east. The bridge is at x −40. The yard is walkable through the gate.
- Market views are still pixel-identical to main. Cost is about the same: 536 meshes and 532k triangles.
- `npm test` passes, including a turn-by-turn walk from the market to the istana stairs.

## Swimming, climbing, kampung and hens · 17 December 2026

- **Height layer:** a small solid-box layer (`src/body.js`) adds standing height, walls, stairs as steps of up to 0.45 m, and ledges. The istana, masjid and kampung houses use it, so their stairs and doors work and their floors can be walked.
- **Climbing:** Space climbs any ledge up to 3.7 m within reach, following the old `climbing.ts` search for the lowest ledge with room on top. Otherwise it jumps.
- **Swimming:** Space at an edge facing water jumps in. You swim at 2.2 m/s, or 3.4 with Shift. Ctrl, Q or LB dives, with 8 s of breath, a gasp when it runs out, and an underwater tint and breath bar. You walk out onto a shore, or press Space to climb a quay or bank. Boat hulls block swimmers. The constants come from the old `SWIM`.
- **Kampung:** five houses north of the istana path, from the old `kampung.py`: two rumah bujang, two rumah serambi and a teratak. Stilts follow the slope, with front stairs, a door gap, windows, gable roofs with crossed horns, water jars and firewood. They can be entered.
- **Hens:** 15 hens in the yards, after the old ayam model and habits. They peck and bob, wander within 5 m of home, and scatter with a cluck when someone comes within 2.6 m.
- **Checks:** 56 Node tests and the smoke test pass. The smoke test climbs the istana stair into the hall, enters a kampung house, climbs the masjid wall, jumps off the quay, dives, surfaces and climbs back out, and startles a hen. Market views are pixel-identical to the previous main.
- **Cost:** 629 meshes, up from 536, and 543k triangles, up 2%. Software frame times are unchanged.
- **Unverified:** feel on a real controller and on touch, and swimming audio by ear. House interiors are empty.

## Bigger map, third person, horses and townsfolk · 17 December 2026

- **Map:** the land grows from about 75 × 95 m to about 255 × 330 m. It has a natural coast with beaches and headlands, a west ridge, and a river that winds inland and is crossed by two bridges. The far mountains move out so they no longer cut through the land.
- **Placement:**
  - The istana stands on a level hilltop, reached by a path from the gate.
  - The masjid is across the river.
  - Two kampung: one by the river (8 houses) and a fishing village on the south beach (5 houses).
  - Rice paddies with a hut stand by the upstream bridge, and a horse paddock with a shelter is near the fishing village.
  - About 900 trees and palms are grouped by area so off-screen ones are culled.
- **Shadows** follow the player across the land. The market keeps its original shadow framing.
- **Third person:** O, the person button or R3 switches. The player figure reuses the townsfolk model. It walks, swims, climbs and rides, and the camera pulls in before walls and the ground. The Third Shot stays first person.
- **Horses:** three in the paddock, one by the istana and one by the market gate. E mounts and dismounts. W walks, Shift gallops at 8.5 m/s, and Space hops. Horses keep to dry land and cannot pass walls, fences or stairs. One you leave behind grazes where it stands.
- **Townsfolk:** 8 people to talk to with E: the harbourmaster, ferryman, imam, palace guard, stable boy, fisherman, a river villager and a rice farmer. Each turns to face you and has two or three lines. Walking away ends the talk.
- **Checks:**
  - 63 Node tests and the smoke test pass.
  - The smoke test walks the istana route into the hall, enters a river house, climbs the masjid wall, swims and dives, startles a hen, talks to the stable boy, gallops, switches to third person and gets down.
  - The market opening view is unchanged.
- **Cost:** 957 meshes and 771k triangles, up from 629 and 543k. Software frame times stay the same in the market (912 ms vs 982 ms) and are lower inland (about 560 ms).
- **Unverified:** how riding and third person feel on a controller and on touch.

## Old buildings and furniture ported · 18 December 2026

- **Furniture**, from the old `perabot.py`: every kampung house now has mats, pillows, a rolled sleeping mat, a chest, a shelf with pots, an oil lamp and a sarong line. Serambi houses add a dais with bolsters, a betel set and spears. The teratak is a kitchen with a hearth, pot, jar and dish rack.
- **Istana hall**, from `balairung.py`: a carpeted aisle, raised side platforms for the chiefs, a stepped throne dais with cushions, white umbrellas, a hanging cloth and brass lamps. The platforms and dais steps can be walked on.
- **New buildings**, rebuilt in code from the old Blender scripts:
  - Two surau: a small one with a pyramid roof in the fishing village and a gabled river one upstream. Both have bar windows, a mihrab, mats, book rests and a beduk.
  - Two godowns by the masjid road: a timber one on stilts and a laterite one with barred vents, both stacked with crates and sacks and with loading steps.
  - A blacksmith's forge by the paddock, with a glowing hearth, bellows, an anvil, a quench trough and blades.
  - A shop street off the istana road: a row of three shops (fruit, porcelain and pots) facing four market stalls (dried fish, rice, betel and spices).
  - A keramat tree on a knoll and an old grave under a shingled shelter.
  - The Bendahara's compound: a large house inside a palisade with a roofed gate, white umbrellas, spears and a two-tier balai.
  - A scholar's house with a teaching pavilion and a well.
  - Jetties you can walk out on, in the river village and at the fishing beach.
  - Mango, rambutan and durian trees in every house yard.
- **Checks:** 66 Node tests and the smoke test pass. The new placement test keeps every building on gentle dry ground, off the paths, clear of the river and apart from the other buildings.
- **Cost:** 971 meshes and 827k triangles. Software frame times are unchanged.

## Day, night and weather · 18 December 2026

- **Clock:** time passes at one game hour every two real minutes, through dawn, daylight, golden hour, dusk and night. T jumps to the next of morning, daylight, golden hour or night. The Third Shot always plays at golden hour with the clock stopped, and the still mode used for screenshots and tests stays at golden hour too.
- **Sky:** the sky, sea, fog, sun and shadows blend continuously between the old daylight and golden-hour presets and a new moonlit night with stars and a moon. Market lamps light from golden hour through the night, and a warm lantern lights the ground around you after dark. Shadows refresh when the sun moves.
- **Rain:** showers arrive at random, about one in seven game hours, and last 25 to 80 game minutes. Rain streaks fall around you, the sky greys, fog thickens, sun glints leave the sea and a rain hiss plays.
- **Sleep:** inside a kampung house, E sleeps until 7 in the morning, or rests until evening if it is daytime, with a fade to black.
- **Checks:** 71 Node tests and the smoke test pass. New tests cover smooth phase changes over a full day, the T cycle, shower frequency and sleeping. The smoke test sleeps in a river house and presses T. The golden-hour market views are pixel-identical to the previous main.

## Town life · 18 December 2026

- **Named people**, ported from the old `kenalan.ts`:
  - The six people: Pak Awang the smith, Budin his errand boy, Mak Dara who sells dried fish, her husband Jusuh, Melur who sells betel, and her mother Mak Suri.
  - Each works by day, stands in their yard in the evening and sleeps at night. They only move between places when you are out of sight.
  - A spice seller and a rice seller keep the stalls, and the Bendahara's steward keeps his yard.
- **Jobs**, ported from the old `jobs.ts` and adapted to the new map:
  - Seven jobs that follow on from each other: blades for the hill, fish for the drying rack, the betel box left at the well, the frightened errand boy, the fisherman ashore, Mak Suri's cough and a meal at Pak Awang's.
  - You talk to people, bring them rice or fish, and find things left at a well and on the river bank. Each job pays pitis once.
  - The rice seller and Tok Mat sell rice and fish.
  - A panel under the title shows the current step and your pitis.
- **Street events**, from the old `street.ts`:
  - A thief runs from the spice stall. He tires after 14 s, so you can catch him on foot, and the trader rewards you for the goods.
  - A lost boy follows you home to his mother.
  - The toll event waits for the guards and patrols in batch 5.
- **Prayer:** at the five prayer times the beduk sounds and a call to prayer plays, louder near the masjid. Eleven worshippers stand, bow and prostrate in rows inside it for about a minute.
- **Silat:** two pairs practise in the Bendahara's yard in the morning and late afternoon.
- **Riders:** two riders travel the road from the market gate over the bridge to the river village, and stop for you.
- **Checks:**
  - 78 Node tests and the smoke test pass.
  - The tests play all seven jobs to the end and check the pay, show that a tired thief can be caught on foot and a fresh one gets away, walk the lost boy home, and check prayer and silat times.
  - The smoke test takes a job from Pak Awang.
  - The market views are pixel-identical to main.
- **Cost:** 1448 meshes (figures that are not out yet are hidden) and 915k triangles. Software frame times are unchanged.

## Boats, fishing and wildlife · 18 December 2026

- **Rowing:** three sampans you can row, one each by the river village, the fishing jetty and the market bridge. E boards from a jetty, the shore or the water. W and S row, A and D turn, Shift rows harder. The hull stays on deep water and stops against boats and the shore. E steps ashore when there is a bank or deck within reach. In third person you are seated at the oars.
- **Fishing:** Tok Mat sells a hook and line for 5 pitis. Then E facing water, from a jetty, a bank or a sampan, casts a float. After 4 to 14 s, sooner from a boat, a fish bites and you have 1.3 s to strike with E. Fish go in your bag, so Mak Dara's job can be done with your own catch. Walking away reels in.
- **The royal elephants:** two stand below the istana, ported from the old `GAJAH_RIDE`, each with a howdah and white tusks. E rides one, high above the trees, at 1.9 m/s or 4.6 with Shift.
- **Wildlife**, after the old `fauna.ts`:
  - Goats in three yards.
  - Water buffalo wallowing in the paddies. They do not run.
  - Macaque troops on the forest edges, and mouse-deer that dart off from far away.
  - Egrets on the paddies and the river bank that take off when you come close.
  - Two crocodiles patrolling the river. They go for a swimmer within 14 m, and a bite sends you scrambling onto the nearest bank.
  - Bats over the river village at dusk, and fireflies along the river at night.
- **Checks:**
  - 82 Node tests and the smoke test pass.
  - The tests cover rowing speed and turning, launch depth, fish bite timing, and that animals stay on dry land.
  - The smoke test boards the jetty sampan, rows out and back, and steps onto the jetty.
  - Before the first frame, the market views are pixel-identical to main. This also caught a sampan and a buffalo sitting at the origin.
- **Cost:** 1732 meshes and 934k triangles. Software frame times are unchanged.

## Soldiers, stealth and combat · 18 December 2026

- **Patrols:** five Portuguese soldiers, in morion helmets and breastplates and carrying halberds, walk beats at the market bridge, the fishing beach, the paddy bridge and the river village.
- **Senses**, ported from the old `logic.ts`:
  - Each soldier has a 100° view cone with a line-of-sight check against walls and trees.
  - A meter fills while he can see you. The patrol, suspicious, alert, search state machine is the old one, with a ? or ! over his head.
  - He sees 20 m by day and 9 m at night. Your lantern raises that to 14 m unless you crouch.
  - Crouching (Ctrl, or clicking the left stick) slows you, lowers you, halves how far you can be seen and makes no sound. Running can be heard from 9 m. Swimming underwater hides you.
  - An alerted soldier shouts, and everyone within 22 m joins in.
- **Combat**, with the old numbers:
  - You have 3 health, which comes back one point every 3 s after 5 s without being hit. Soldiers have 3 health.
  - Strike with a click while the mouse is captured, J or RB, at 1.9 m reach with a 0.45 s cooldown.
  - Parry with a right-click, K or LB, live for 0.3 s. It staggers the soldier for 1.8 s, and one blow then fells him.
  - Roll with L or LT. It moves you 7.5 m/s for 0.55 s and can't be hit for the first 0.4 s.
  - Soldiers wind up for 0.65 s before they strike, so you can see it coming.
  - Losing all health fades to black. You wake at the market gate with 5 pitis gone and the soldiers back on their beats.
- **Takedowns:** behind a soldier who is not fighting you, E or a strike puts him down quietly.
- **The Third Shot** still plays undisturbed, because soldiers stand down while it runs.
- **Checks:** 89 Node tests and the smoke test pass. New tests cover the state machine, view cone and ranges, meter, takedown angle, wind-up, dodge and parry, the killing blow, being beaten, health regeneration and the beats. The smoke test takes down one soldier and fights another. The market views are pixel-identical to main.

## Stones, the toll, saving and the map · 18 December 2026

- **Stones:** X, or up on the d-pad, throws a stone in an arc. You carry three, and one comes back every 20 s. Where it lands it knocks or splashes, and any unaware soldier within 16 m goes to look. Soldiers already fighting ignore it.
- **The toll**, the last of the old street events: by day near the stalls, two soldiers squeeze the rice seller. A stone within 16 m turns their heads and he slips away. Find him afterwards for 20 pitis. Leave it, and after 55 s they take the toll and go.
- **Autosave:** your jobs, bag, pitis, stones, time of day and position (on foot) are saved every 10 s and when you leave the page, and come back when you return. "Start over" in the guide clears the save. Screenshots and tests never read or write it.
- **Map** (Tab, N or the Back button): the island drawn from the terrain, with the market, beaches, paths, the river and place names. It marks you, everyone in town, the soldiers in red and your current goal in yellow: the next person for a job, a thing to find, the thief, the lost boy's home or the toll.
- **Checks:**
  - 92 Node tests and the smoke test pass. New tests cover a stone being heard, throw range, the toll's distraction and timeout, and save, load, clear and a corrupt save.
  - The smoke test throws a stone at a soldier and opens and closes the map.
  - The market views are pixel-identical to main.

## Tools, stamina, pause and Malay text · 18 December 2026

- **Tool belt:** X throws whatever is chosen, and Q, or left on the d-pad, switches between stone, pepper and torch. The HUD shows the tool and how many you have.
- **Pepper (lada):** blinds every soldier within 4.5 m for 3.5 s, even mid-fight. You start with 2, carry up to 5, and the spice seller sells a handful for 2 pitis.
- **Torch (obor):** thrown, it burns for 30 s with a flickering light. Soldiers within 16 m come to look, and anyone standing within 6 m of it at night is seen as if lit. You start with 2, carry up to 4, and Pak Awang sells them for 2 pitis.
- **Lamp:** B, or down on the d-pad, puts the night lantern out or lights it again. With it out, soldiers see you at 9 m instead of 14.
- **Whistle:** H, or right on the d-pad, calls the last horse you rode. A horse far off is first brought round out of sight behind you; it then gallops in, steers around posts and fences, and stops beside you. Soldiers within 15 m hear the whistle.
- **Stamina:** running on foot lasts about 7 s, a gallop about 22 s. A bar shows it while it recovers, and it turns red when you are winded and must walk until you get your breath back. The volley mission is exempt.
- **Pause and settings:** Escape, ?, or Start on a gamepad pauses the game and opens the guide. It now holds language, look sensitivity and invert. Hide interface moved to U.
- **Touch:** a row of buttons beside the jump button puts the lamp out, whistles, changes tool and throws. The throw button shows the tool and how many are left. The buttons hide while flying and during the volley. A second row is always there: crouch (a toggle), roll, parry and a larger strike button. The map has its own button in the top bar.
- **Bahasa Melayu:** every line, name, job, label, caption and control is available in Malay, written for this game. It follows the browser language at first and remembers your choice. A test fails if any visible English line lacks a Malay version.
- **Checks:**
  - 101 Node tests and the smoke test pass. The smoke test blinds a soldier, throws a torch, whistles a horse in, runs until winded, and switches to Malay and back.
  - The market views are pixel-identical to main.

## The market flees · 18 December 2026

- In The Third Shot, the crowd now runs. Shortly after the first shot hits the water, people on the promenade and the waterfront break and run through the market lanes, out of the gate and up the road toward the istana, disappearing as they reach it. Anyone closer to the splash goes first. The stall keepers behind their counters stay crouched until the pier is hit; those boxed in by their stalls hide where they are.
- Routes are found once on a 1 m grid from each person's spot to the market gate, then follow the istana road. When the volley ends everyone is back in place.
- The calm market is unchanged and pixel-identical to main.

## Trade: selling, real stalls and boatmen · 18 December 2026

- **Shop panel:** anyone who trades now opens a panel after their greeting, listing what they sell and what they buy, with prices and how many you carry. ↑/↓ or W/S chooses, E buys, X sells, Esc leaves. On a gamepad, the d-pad chooses, A buys, X sells and B leaves. On touch, tap Buy or Sell. You stand still while the panel is open, and it closes if you walk off.
- **Selling fish:** a catch is sometimes a big fish (1 in 5 from the bank, about 1 in 3 from a sampan). Mak Dara buys fresh fish for 2 and big fish for 6; the ferryman and the prahu merchant pay 10 and 11 for a big one.
- **The stalls:** Mak Dara (dried fish, hooks), the rice seller, Melur (betel) and the spice seller (pepper, spices) each keep a shop at their gerai. The shop row has three keepers: Mak Limah (fruit), Tan Ah Seng (porcelain) and Mohan of Gujarat (cloth). Pak Awang sells torches and Tok Mat sells hooks and fish.
- **Boatmen:** up to three boats paddle the water around you (one at night): a fisherman in a sampan, a ferryman with a passenger, and a merchant on a covered prahu loaded with cargo. They steer clear of banks, jetties and other boats. From a bank, a jetty, the water or your own sampan, walk or row close and press E to trade. A boat waits while you trade.
- **Goods to carry:** rice, fish, fruit, betel, spices, cloth and porcelain, 20 in all, plus your pepper, torches and hook. Prices differ by shop, so buying spices off the prahu and selling them to Tan Ah Seng makes a few pitis. No shop buys anything back for more than it sells it for.
- **Checks:** 107 Node tests and the smoke test pass. The smoke test hails a passing fisherman from the jetty, buys from him and sells him rice. The market views are pixel-identical to main.

## Food, swimming and boarding · 18 December 2026

- **Food heals:** Z (hold Y on a gamepad, or the ✚ touch button) eats the best thing in your bag: fruit or dried fish heal one, a rice parcel heals two. Eating also gives you your breath back. Rice parcels are sold by Mak Limah and the ferryman for 3 pitis.
- **Diving in:** Space at the water's edge now dives in an arc, from jetties, banks and ship decks, with a splash, and you surface after a moment underwater.
- **Swimming:** in third person the swimmer lies in the water and does a crawl when moving, treads water with head and shoulders out when still, and breaststrokes underwater, tilting down as you dive and up as you rise. Ripples spread behind you. The third-person camera no longer jams into the swimmer's head.
- **Getting out:** walking out onto a beach or bank is a short wade and climb rather than a jump.
- **Ships:** the five junks in the harbour have decks you can walk on. Swim or row alongside and press E to climb aboard, or Space up from the water. Walk off or dive off the side.
- **Harbour sampans:** the moored sampans in the market harbour can now be rowed, as well as the three at the jetties. The covered sampan from The Third Shot stays put. Starting The Third Shot puts them all back.
- **Checks:** 107 Node tests and the smoke test pass. The smoke test eats, swims out to a junk, climbs aboard, dives off and rows a harbour sampan. The market views are pixel-identical to main.

## The deep sea, wrecks and real fishing · 18 December 2026

- **Deeper sea:** the seabed now falls away to about 10 m offshore (it was 4.6). The shallows near the shore are unchanged, and from above the water looks the same.
- **Diving:** hold Ctrl, Q or LB to keep going down, all the way to the bottom; look down while swimming to dive faster, let go to float up. Breath lasts 15 s.
- **Underwater:** below the surface the water turns murky teal, light dims, the sky is replaced by the surface seen from below, and the seabed continues past the old edge. The third-person camera follows you down.
- **On the seabed:** about 2,400 strands of swaying seaweed (rumpai laut) in patches, rocks and coral, and 26 schools of fish that circle and scatter when you swim close.
- **Shipwrecks:** three sunken ships lie in deep water: off the south harbour, the north harbour, and the southern beach. Each has a chest; swim down and press E to open it for pitis and porcelain, gold or cloth. Gold sells to Tan Ah Seng or the prahu merchant. Tok Mat drops a hint. Opened chests stay open.
- **Fishing:** eleven kinds of fish, by water: river (catfish, baung, giant prawn), sea (mackerel, scad, sea bass, stingray) and deep water from a boat (grouper, golden snapper, red snapper, Spanish mackerel). Weights vary, and heavy ones count as big fish. A bite now starts a reel: hold E (A, or the action button) to wind in, ease off when the strain bar goes red or the line snaps, and let go too long and it slips the hook. The pause panel shows the kinds you have caught and your biggest of each.
- **Checks:** 111 Node tests and the smoke test pass. The smoke test reels in a fish from the jetty and dives to a wreck to open its chest. The market views are pixel-identical to main.

## Households, lamps, saddlebags, fish and wrecks · 18 December 2026

- **Households** (from the old game's homes): ten of the thirteen kampung houses have a family of one to three, always the same. By day they are out or about the front of the house; from 18:00 they sit indoors; from 21:30 they sleep. Each house has a door that swings open as you walk up. At night an occupied house is barred from inside with a palang: hold E at the door to force it (slow, and every heave can be heard by soldiers within 14 m; it may wake the family). Walk in on a family that is awake, or stand about in a sleeping house without crouching, and they cry thief and the guards nearby come. A forced door is mended by morning.
- **Searching:** each house can be searched once (E inside) for pitis and sometimes goods: rice, betel, fruit, cloth, porcelain or gold, by the kind of house. Searching a sleeping house can wake them. You can only sleep in an empty house.
- **Lamps:** occupied houses light a pelita by the door from dusk until the family sleeps. The three nearest lit houses cast real light (the old game's lamp pool), and anyone standing in that light at night is seen as by day.
- **Saddlebags:** I (or hold Back, or the bag button) opens your bag. With your horse under you or beside you it shows the saddlebags too: stow goods (up to 30) to carry more than your own 20, and take them back out. Without the horse, food can be eaten from the bag.
- **Buildings:** the stone warehouse now has steps down to the ground, so every building can be walked into.
- **Fish** have a body, tail and fin, swim with a wagging tail, and come in five looks: silver, gold, red, brown and pale, by school.
- **Wrecks** are solid: you can't swim through a hull, you can rest on a sunken deck, and the camera stops at the timbers. The chests sit beside the hulls.
- **Checks:** 117 Node tests and the smoke test pass. The smoke test searches a house, forces a barred door at night and is caught inside, and stows rice in the saddlebags from horseback. The market views are pixel-identical to main.

## Shop shutters and the menara · 18 December 2026

- **Shutters:** from 19:00 to 07:00 the shop row is shuttered and barred, and Mak Limah, Tan Ah Seng and Mohan go home. Hold E at the shutters to force them (loud, like a house door); inside, the shop can be searched once for 12 to 30 pitis and often porcelain, cloth or spices. Forced shutters are mended by morning.
- **The menara:** a wooden watchtower stands just outside the masjid's north wall, about 18 m to its lookout. A stair winds up inside around a central post, four flights to a turn, to an open, railed lookout under an attap roof with a drum. Trees within 30 m of it are cleared so the view reaches the river, the coast, the kampung and the hill; the rest of the island's trees are unchanged. It is on the map.
- **Climbing the outside:** beam ends jut out from all four walls every 2.4 m, alternating left and right of centre. Face along the wall toward the next one up and press Space; the last one puts you on the lookout rail.
- **Checks:** 117 Node tests and the smoke test pass. The smoke test forces the shutters at night and searches the shop, and checks the tower's stair reaches the lookout from its door. The market views are pixel-identical to main.

## Hanging and shimmying · 18 December 2026

- **Grab:** Space at a ledge more than 2.1 m above your feet now jumps up and hangs from its edge, facing the wall; lower ledges are still vaulted straight onto.
- **While hanging:** A and D shimmy along the edge (onto the next ledge if it lines up at the same height); W pulls up if there is room on top; Space leaps to the nearest ledge up to 2.75 m above or 2.3 m to the side, toward the direction held; S or C lets go.
- **Controller:** A (Cross) leaps the way the stick points, or pulls you up when there is nothing to leap to; B (Circle) lets go instead of returning to the market.
- **Drop to hang:** crouch-walk off an edge and you catch it and hang.
- **Third person:** arms up on the edge, a hand-over-hand sway while shimmying, legs tucked in a leap.
- **The menara** can now be climbed hand over hand: hang from the first beam end, leap up and across to each next one, pull up at the top.
- **Crouch on C:** C (or Ctrl) crouches and dives. Ctrl held swallowed every other key, and Ctrl+W closes the browser tab, so crouch-walking on a keyboard never worked. Sound captions are switched from the pause panel.
- **Checks:** 117 Node tests and the smoke test pass. The smoke test hangs from the tower, leaps up six beams, shimmies, pulls up and gets onto the lookout. The market views are pixel-identical to main.

## One control scheme, three ways · 18 December 2026

- **The controller is the standard:** each of the 18 buttons of a DualSense in the browser's standard layout has one job: ✕ jump/climb/leap, ○ crouch/dive/let go/leave, □ interact (hold to reel or force), △ eat, L1 parry, R1 strike, L2 roll, R2 run, Create map, Options pause, L3 free camera, R3 third person, d-pad throw/lamp/change tool/whistle, PS bag, touchpad The Third Shot. Xbox pads get the same jobs by position (A, B, X, Y...).
- **Every one has a key and a touch control** (src/controls.js is the single list; a test fails if any action loses its controller button, key or touch control). New on touch: push the stick to the edge to run, and the crouch button lets go when hanging and dives when swimming.
- **Prompts show the right glyphs:** ✕ ○ □ △ on a PlayStation pad, A B X Y on an Xbox pad, keys otherwise. The pause panel lists every action with its key, button and touch control, and can be worked with the d-pad and ✕.
- **Changed:** the old controller layout (A interact-or-jump, X The Third Shot, Y free camera, hold Y eat, hold Back bag, LB dive, B return to market) is replaced by the table above.
- **Checks:** 119 Node tests and the smoke test pass; the smoke test plays The Third Shot and its ending card with a standard pad. The market views are pixel-identical to main.

## Open work

- Measure frame times on the target hardware before adjusting the performance thresholds.
- Future gameplay options include stealth, furnished interiors, more dialogue and one compact mission. Story and production decisions are still open.
- Historical review is pending.

## Coast, chart and controls · 18 December 2026

- Pulled 38 commits through b336f61. The first checkpoint, 13294c6, opens the former north and south harbour boundaries, extends the seabed, adds layered inland foliage and clears trees around the Bendahara compound. The traveller has a folded headcloth, a sash, a sheathed keris and revised third-person movement and combat poses.
- The chart now shows the coast, buildings, roads and active goal. It takes taps, keyboard arrows or a D-pad, pauses play and gives a bearing to one destination. Reorganised touch controls and moved settings up in the pause panel. Reworded hints in English and Malay. Kept the audio clue as text if sound captions are off and removed the duplicate if they are on.
- Initial smoke testing caught a startled hen running into an obstruction. Running hens now try alternate escape angles. The original assertion remains. A temporary accelerated browser harness initially failed to initialise due to a bad replacement, then passed. The committed smoke harness uses a position-only helper for repeated walking setup and still renders real views and the quality changes.
- The water check uses a one-metre grid starting beside the quay. All three wreck positions are reachable within the chest interaction radius. It checks the surface collision rules, not player oxygen, diving or piloting a particular boat.
- Final npm test passed all 120 Node tests and the full offline Chromium playthrough with no page errors or remote requests. The keyboard route recovered the orders and freed the sampan in 9.76 simulation seconds. The smoke test now verifies route connectivity, waypoint selection and clearing, a paused countdown and the phone menu.
- Inspected actual renders of the market, inland roads, river, traveller and chart. Checked phone layouts at 390×844 and 844×390. One still-mode screenshot after resizing caught the cleared canvas. Repeated at a fixed 1280×768 with the third-person render function and verified the character and waypoint. Device rotation during play, frame pacing on the Windows Deck, physical controls and audio by ear remain untested.

## The jetty · 25 December 2026

- A small walkable jetty in a new, realistic look is the main page. The owner played it and approved the look ("Wow"). The market moved to /market/, unchanged.
- Free Poly Haven models and surfaces (CC0), about 29 MB in total. The hero's body, clothes, walk and controls come from the market. Only walking, running and looking around.
- Fog inside every material, mirrored renders for wet wood and water that take turns, half-resolution mist and contact shade, lamp shadows drawn once, a soft capsule shadow for the hero. The picture gets softer on slower graphics chips to stay smooth.
- Loading bar, English and Malay, a notice for phones that links to the market, and a share picture.
- Measured on the owner's PC (GTX 1050 Ti, Chrome, 1280×800): 60 frames per second while walking and running. On the physical Steam Deck the owner played the live page and called it smooth; no number was taken and the sticks were not confirmed. No touch controls.
- `node --test` passes, including the new tests/jetty.test.mjs. The two Python tests were edited for the new path but not run: this PC has no Python.

## New hero and a faster start · 25 December 2026

- A realistic hero replaces the old plain figure on the jetty. The owner approved him standing and walking. Files in jetty/assets/v1/hero, code in jetty/src/hero.js.
- The jetty starts much sooner. Most surfaces share one lighting program, lamps are worked out in a loop, programs start before the files arrive, and downloads start at once (jetty/src/load.js, Post.warm). The sacks are settled at build time (jetty/ready.mjs).
- Before the hero was added: about 5 seconds to start on the owner's PC with local files, down from 17 to 27, the same picture and 60 frames per second. With the hero only a start-up check was done; the owner is checking the rest.
- All nine named people from the older game stand along the jetty with new bodies (jetty/assets/v1/people, jetty/src/folk.js). They are solid, look at you, and say their old lines in English or Malay when you press E or A on a controller. They do not walk. The owner checks how they look.

## Jetty parkour · 25 December 2026 · codex/parkour

- Added height-aware collision, roof and prop footing, move planning, buffered controls and bilingual help. A talks when someone is in reach. Space or A goes up or over. C or B drops.
- Added tests/parkour.test.mjs for the roof crossing, contacts, obstacles, releases and seeded inputs. The owner asked to skip the build and tests. Body animations are with Claude.
- Mobile controls landed at bee6ece on codex/parkour. Choose Play on this phone for the thumbstick, Jump or Talk and Drop. No build or device test ran.
- On main at 7007f9f, the player passes the edge to the five poses that use hand contact.
- Animations for all ten moves at 13fb372. `jetty/src/poses.js` sets key hand, foot and body positions and solves the arms and legs from them. Each move was drawn frame by frame on a scratch page. A moving hop takes a stride, and a landing at speed goes straight into the walk or run. The climb, the leap, the running drop and a running hop were played in the built game with software graphics. No test suites, controller, phone or real graphics card.


## Budin’s kite · 25 December 2026

- Optional errand on the jetty at 2d99563. Find the kite near x 3.45, z 0.6 on the right roof, with or without Budin’s hint. Talk to him to send it up above the lamps. Progress lasts until reload. English and Malay. No build or playtest.

## Jetty movement · 25 December 2026

- c8a659f carries walking and running speed through short hops and returns control on touchdown. Standing hops stay in place. No build or tests run.
- 979505d checks the last running steps and the leap together. Only the airborne span counts toward the 3.2 m limit.
- 445446c adds a 1.3 m loading platform on the right at spawn. Climb it, line up near x 2.5, sprint toward the shed and jump near z 4. The hero can catch the roof and pull up. Neither change was built or tested this pass.

## Jetty camera and sound · 25 December 2026

- 55c8bda moves the camera to `jetty/src/camera.js`. It follows his head down in a roll, keeps out of the thatch and steps around people and posts. Before, he was below the picture for most of the roll and vanished when he ran between two people.
- 52e3808 adds `jetty/src/sound.js`: steps timed to his feet, wood and thatch, a sound for each move, water, creaks, and M to mute. Nothing is downloaded.
- Played as a scripted run in the built game with software graphics. The audio was rendered and measured with no clipping, but nobody has listened to it. Mute and starting on a key press were checked in Chromium. No test suites, phone, controller or real graphics card.

## People react to the hero · e812151

- People on the jetty lean and step aside when he runs close past, duck when he drops near them, and look up when he is on a roof, where one points and calls out. They settle within a few seconds.
- Looked at each reaction in Chromium with software rendering. No test suites were run, at the owner's request.

## Above the jetty · 25 December 2026 · e37834f

- The left roof leads over two gates and a timber span to a platform above the deck at z = −18.25. Missing the takeoff on a tall gate gives a brief chance to pull back up before dropping to clear deck.
- Skipped the build, tests and visual checks at the owner's request.

## Aboard the big ship · 22a85c5 · 25 December 2026

- A gangway leads from the end of the jetty to the ship's main deck, and a ladder leads up from a low stage at the waterline. All four decks can be walked, using the model's own stairs and ladders. Four crew notice the hero, react and talk in English and Malay. The code is in `jetty/src/ship.js`, with the crew in `folk.js`.
- Checked with screenshots, a scripted walk and climbing out of the water with the real swimming. Touch, controller and frame rate are unchecked. No test suites.

## Swimming at the jetty · 25 December 2026 · a42a7ad

- `jetty/src/swim.js`: he can jump, drop or dive off the jetty and the roofs, swim, dive for 15 seconds, and climb out at any standable edge up to 2.5 m above the water. Posts, the ship's hull and the sea bed stop him.
- Underwater there is sand, weed, fish and a green tint, drawn only while the camera is under. Two mirror renders are skipped then.
- Checked with screenshots and scripted runs in Chromium with software rendering. Real phone, controller, graphics card and sound by ear are unchecked. No test suites were run, at the owner's request.

## A sampan to row · adf4fda

- A wooden sampan is tied up beside the jetty. He gets in with E, sits and paddles it round the harbour and the ship, and climbs out onto any low floor beside it. Keys, touch stick and gamepad all steer it, and prompts are in English and Malay.
- It reuses the rowing rules in `src/rowing.js` and the hull shape from `src/boats.js`, with the jetty's wood texture and mist. The code is `jetty/src/boat.js` and `jetty/src/rower.js`.
- Checked in screenshots and with random steering in Chromium. Not tried on a phone, a real controller or a sloping beach, and nobody has listened to it.

## A kampung ashore · 395afc3

- The far end of the jetty opens onto a beach and a small kampung. He can go into the big house and climb the lookout and the cooking shed. The code is in `jetty/src/shore.js`, `land.js` and `hens.js`.
- The opening draws the same as without it. The eight real lights move ashore with him, so none were added, and there are no new files to download.
- Checked with screenshots and scripted walking, swimming and rowing in Chromium with software rendering. Real graphics card, phone, controller and sound are unchecked. No test suites.

## Thieves and the Temenggung's lock-up · 25 December 2026

- Now and then a thief robs a seller on the jetty or in the kampung. The player can chase, tackle and walk him to a small timber lock-up, where an officer names the offence and the sentence. He earns a few pitis and the guards' trust.
- Code: `jetty/src/thief.js`, `tackle.js` and `lockup.js`. Checked with a build, screenshots and scripted chases. Real devices, sound and chases over the roofs are unchecked.

## Si Kitol · 25 December 2026

- A gossip near the lock-up who moans about his debt and sometimes names a thief. Some rumours are lies about men he owes. A true accusation starts a chase, a false one costs trust and calls the guards. Code: `jetty/src/kitol.js`, with the accused man in `thief.js`. Checked in screenshots and a scripted run.

## A horse and a royal elephant to ride · 48b7eef

- A horse stands in the kampung and a royal elephant in the palace forecourt. He gets on and off with E and rides them with the keys, touch stick or gamepad. The code is in `jetty/src/ride.js`, `gait.js`, `rider.js` and `steeds.js`, and the models are shaped by `jetty/sculpt`.
- The opening draws the same as without them. The models download only when he comes near.
- Checked with screenshots and random riding in Chromium with software rendering. Real phone, controller, graphics card and sound are unchecked. No test suites.
- Rocks (`jetty/src/rocks.js`) now close the shore east of the kampung and at the far corner of the masjid grounds. Two swimming faults that let him pass through thin walls and under the land are fixed in `swim.js`.

## Speed clean-up · 25 December 2026

- `jetty/src/lean.js` draws far people and wooden posts with fewer triangles, skips far people, faces and ropes in reflections, and leaves ropes and far people out of the depth pre-pass. Ropes also use fewer segments.
- The opening went from 495 calls and 5.34M triangles to 301 and 3.84M (`__info`, first frame). From the kampung looking back at the jetty, averaged over two frames: 411 and 6.17M to 359 and 4.53M.
- The hero's own shadow pass no longer uses up a due shadow update, which left lamps that had just moved without shadows from the scenery.
- Compared before and after pictures of the opening and the kampung, and looked at the palace, masjid and water. No page errors. Not checked on a real phone or graphics card. No test suites.

## Sharper picture and full screen · 25 December 2026

- `jetty/src/picture.js` now sets the drawing size. The game drew at most one pixel per CSS pixel, about a third of a strong phone's screen in each direction. Auto now goes up to 2 while frames stay smooth, and comes down if they don't. Sharp goes up to 2.5 and accepts about 30 frames a second. Smooth stays at 1 or below. The choice is remembered.
- A full screen button sits above the picture button. The canvas follows the visible height on phones.
- On a simulated phone screen, Sharp drew 990 × 1750 instead of 396 × 700, and both buttons worked. A simulation of strong, medium and weak phones settled without swinging. Not checked on a real phone. No test suites.

## Elephant in the palace mist · 25 December 2026

- The elephant showed as a white shape from the outer gate, because the animals kept the jetty's thick mist on the palace hill. `mist` in `steeds.js` now thins it there, as for the guards. Compared pictures from the gate before and after.
