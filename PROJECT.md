# Project brief

Keris is an original game about a 26-year-old man in 2026 who inherits a family keris and lives as his ancestors in Melaka in 1511. Keris Lab is a small independent experiment to test whether the waterfront feels worth exploring and can run well on accessible hardware. The current build includes a walkable environment and an optional timed opening called The Third Shot.

## What to preserve

- A first view with an active market on the left and a ship and sunlit water on the right. The user liked the existing visual direction. Golden hour, daylight, the three viewpoints and the open exploration loop all matter.
- A portable offline build for a solo developer using a Windows Steam Deck OLED with an external display, keyboard and mouse. Keep touch and gamepad support usable. The project currently needs no paid service or external asset download at runtime.
- A separate codebase. The existing game and map remain independent. The prototype uses original, stylised visual interpretations of maritime Southeast Asia. Accuracy of individual buildings, clothing and ships is unverified.

## KIV

- **Consider a PC-first Steam release.** Keep one codebase with three performance profiles. Allow richer graphics and simulation on PC, balance quality and frame rate on Steam Deck with controller support, and keep mobile lightweight with touch controls. Retain the browser build for rapid testing. Benchmark demanding features such as ship physics on each platform before choosing defaults. The three profiles are done (29 December 2026, `jetty/src/profile.js`) but not measured on real devices. The Steam release itself is on hold.

- **Get the game ready to sell on Steam.** The owner said to start KIV on 30 December 2026.
  1. **Saving.** Done on 30 December 2026 (`save.js`). It saves by itself every ten seconds when he is safe, on pause and on leaving.
  2. **Menus.** Done on 30 December 2026 (`menu.js`, `hints.js`): start screen, pause, settings, controls list for keys, controller or touch, and one hint at a time.
  3. **Controller.** Menus, map and play all work from the pad in tests. Still to try on a real controller and the Deck.
  4. **Enough to do.** Decide on a goal, a story and an ending or a loop worth paying for.
  5. **Windows app.** A test build works from `desktop/` (Electron): after `npm run build`, run `npm install` and `npm run pack` in `desktop`. It makes a folder with `Keris.exe`. The Linux build of the same code was run here: it loaded without errors and quit from its menu. The `.exe` itself has not been run on Windows yet, and it is not signed.
  6. **Asset rights.** Checked on 30 December 2026: `jetty/RIGHTS.md`. Every shipped file may be sold. The owner still has to decide about the Twin Towers.
  7. **Steam Deck.** Aim for Valve's Verified label and check its current rules first. Make all text readable on the 7-inch screen, carry on properly after sleep and wake, and measure the frame rate in the kampung by day. The owner's Deck runs Windows, so also test on SteamOS, through Proton first and with a Linux build if Proton gives trouble.
  8. **Public code.** Decide whether to make the GitHub repository private before release.

- **Set the modern story in Kuala Lumpur in 2026.** Place Tok’s house in Kampung Baru, with the KL skyline visible beyond the traditional homes. Keep the first-person view. Phases 1 and 2 are done. The other two are on hold.
  1. Open the study door and let Aiman explore the rest of Tok’s house. Done on 29 December 2026.
  2. Extend the walk to the porch, front yard and neighbouring houses. Done on 29 December 2026.
  3. Add nearby KL streets and shops.
  4. Explore how the keris could take Aiman from KL to his ancestor’s location in Melaka in 1511.

- **Split the giant functions.** Done on 31 December 2026 for `masjid.js`, `rooms.js` and `fight.js`.

### Character progression and physique

First pass done on 30 December 2026 (`fit.js`, `physique.js`): Strength, Stamina, Focus, muscle and fat, trained by ordinary play, shown on his body and in the pause menu. Losing fitness is a setting, off by default. Aiman lifts weights and pedals in the yard. Reading at the masjid’s two spare book stands and praying on the rear mat train Focus. Body load, strength and parkour practice affect movement. All numbers are guesses until someone plays.

- **Attributes and HUD.** Build on Health and Stamina, add Focus and track Strength. Try levels 1–100. Show three small meters for Health, Stamina and Focus that fade when full and idle. Focus could briefly slow combat, highlight threats and objects, improve throwing accuracy or reveal ancestral memories.
- **Training and recovery.** Let ordinary play count. Try gym sessions and cycling in 2026, silat, rowing and physical work in 1511, and running and swimming in either era. Reading, meditation and prayer could train Focus. Sleep and meals restore depleted meters. Protein supports muscle growth alongside training. Use diminishing returns for repeated activities.
- **Optional loss of conditioning.** Track inactivity per attribute in played days only. Allow three days off, then try daily losses of 1% on days 4–7, 2% on days 8–14 and 3% thereafter. Retain at least 75% of each peak and retrain at twice the normal rate up to that peak. Keep learned techniques permanently. Allow players to disable decay.
- **Visible physique.** Track muscle mass and body fat independently on 0–100 scales. Let exercise, diet and inactivity gradually change appearance. Explore Three.js morph targets once clothing and animations can adapt without clipping. Give Aiman and each ancestor separate physiques while sharing learned skills and Focus across eras.
- **Strength and movement.** Strength helps melee attacks, grappling, carrying and climbing. Base acceleration, jumping and agility on power relative to body weight and training. Greater weight could increase stamina costs and landing impact. A muscular player who trains for parkour should still be fast.

### Appearance shop

First pass done on 30 December 2026: Devi's stall in Upeh (`shop.js`, `dye.js`). Shirts, sarongs, headcloths, keris hilts and sheaths, the horse's cloth and reins, and the elephant's cloth. Each ancestor has their own clothes, and the keris and animals are shared. Songket makes guards notice him from less far. Devi also offers a loose baju, a tengkolok, two saddle shapes per animal, curls or a braid, and two face shapes per ancestor.

- **Where and how.** A cloth trader or tailor in Upeh, paid in pitis only. No real money.
- **First pass.** Colours for his shirt, sarong and headcloth, keris hilts and sheaths, and colours and patterns for the horse's saddle cloth and reins. Consider the elephant too.
- **Later.** Songket and batik patterns for his clothes, new saddle shapes, and new clothing shapes such as a tengkolok or baju. New clothes must follow every animation without clipping. Hair, face and body belong with the physique work.
- **Clothes that matter.** Try fine cloth that makes palace guards less suspicious and plain cloth that blends into a crowd.

### Making it more fun

Added on 30 December 2026 from [Gogna's 20 game design tricks](https://x.com/gognaa/status/2137959034422776174). All 20 were read and compared with the game. The numbers are theirs. On 30 December 2026 the owner asked Claude and Codex to share the work. The top note in INBOX.md says who does what. Anything not named there waits.

**Best fit, try these first**

- **Instant retry (14) and so close (13).** Done on 30 December 2026 in `fight.js`.
- **The surprise reward (15) and press your luck, with risk and reward (2, 1).** Done on 30 December 2026 in `battle.js`.
- **The power spike (10).** Done on 31 December 2026 in `fight.js`.

**Good fit, bigger jobs**

- **Tools that open the world (19).** The first one is done (31 December 2026): a wreck that needs longer breath. Later: a rope, a pilot or a far island.
- **Race your ghost (16).** Done on 30 December 2026 in `race.js`.
- **Hard counters (7).** Done on 31 December 2026, on land and at sea.
- **Pick one of three (5).** Pak Damar teaches his moves in a fixed order. Let the player choose one of three.
- **Systems that collide (20).** Fire and wind at sea were done on 31 December 2026 in `fire.js`.
- **The hidden shortcut (17).** Three more were added on 31 December 2026 in `lorong.js`.
- **Synergy (6).** Five pairings of crew, clothes and cargo were done on 31 December 2026.

**Already in the game**

- **Perfect timing (4).** Blocking at the last moment locks the enemy's arm.
- **The combo meter (3).** Sepak raga counts kicks, speeds up and remembers the best. Fights have no combo yet.
- **One resource, two uses (8).** Stamina pays for strikes, dodges and blocks.
- **Telegraphed danger (9).** Enemies wind up for about half a second before they hit.
- **Tension and release (18).** At sea, a fight is followed by a few quiet minutes.

**Leave out.** The closing space (12) and the comeback (11) are for matches between several players.

### Ideas from the owner's saved posts

Added on 31 December 2026. Ten posts were read and compared with the game. The owner said to start on 31 December 2026, apart from what needs them.

**Fights and feel**, from [20 game feel tricks](https://x.com/Jessica74087045/status/2137682677822079089)

- **Done on 31 December 2026:** warning for attacks from behind, what a hit cost, one last chance and the strike remembered during a dodge.
- **Let the place answer.** Done on 31 December 2026 in `sound.js`.
- **Already in the game:** late and early jumps, the short freeze on a hit, dodging out of a strike, safe dodges, visible wind-ups, one attacker at a time and instant retry.

**Test whether it is fun**, from [How to make your first video game](https://x.com/alex_prompter/status/2138224887424802987)

- **Watch a friend play.** Hand it over, stay quiet for three minutes and write down every pause. Then ask only, "What were you trying to do there?" Fix one thing at a time.
- **Let the computer play the fights.** Done for land fights on 31 December 2026: `npm run fights`.
- **Say the loop in one sentence.** You do what, while what gets in the way, before what ends it? Use it to decide "Enough to do" in the Steam list.

**Story**, from [How to become good at storytelling](https://x.com/theprasad_/status/2137892640251347143). Use when the story work starts.

- Decide what Aiman wants, what stops him, what he loses if he fails and how he changes.
- Join events with "because" or "but", never "and then". Start in the middle of the action. Let people hide what they mean.

**Selling on Steam**

- **Trailer**, from [How to make a game trailer](https://x.com/KirillOresxma1/status/2137865332245119085). Show what kind of game it is, what the player does and how it feels. List the best moments, check they are not all scenery, and follow the game's own loop. Rough it out with text blocks before recording. Do this after the loop is decided. [HyperFrames](https://github.com/heygen-com/hyperframes) (Apache 2.0), from [14 repos](https://x.com/Ainne_Queen/status/2137288856588165269), could make the titles and the end card.
- **Easier for more people to play**, from [20 sites](https://x.com/jiege2288/status/2137952032086725006). Done on 31 December 2026. The choices left for the owner are under Accessibility in PROGRESS.md.
- **Market research.** Done on 31 December 2026. Sales figures are outside estimates, not official.
  - **Same setting:** [Melaka 1511: The Malay Chronicles](https://store.steampowered.com/app/5132570/) came out on 15 September 2026 at US$2.99 (RM8.15). It is a short educational walk with a quiz, made largely with AI, and had one review. Avoid a title that starts with "Melaka 1511". [Keris' Veil](https://store.steampowered.com/app/3195720/), an unrelated knight game, is also listed.
  - **Closest successes:** [Sailwind](https://gamesensor.info/app/1764530), a sailing and cargo game at US$24.99, about 72,000 sold over five years. [Ghostlore](https://gamesensor.info/app/1783280), Southeast Asian folklore made in Singapore, US$19.99, about 22,000 by estimate, though its maker [said over 30,000](https://www.channelnewsasia.com/singapore/ghostlore-ghost-hunting-game-satay-pontianak-5585066) in 2023.
  - **Price to consider:** US$14.99 and about RM38.50, as [Pamali](https://store.steampowered.com/app/854570/) charges, if there is a story and several hours of play. US$9.99 if it is shorter. The owner decides.
  - **Wishlists:** aim for [at least 7,000 to 10,000](https://howtomarketagame.com/2022/09/26/how-many-wishlists-should-i-have-when-i-launch-my-game/) before launch. Put the page up [at least six months before](https://howtomarketagame.com/2023/03/14/frequently-asked-question-about-marketing-your-game), once the loop and look are settled and three places can be shown.
  - **Next Fest:** February 2027 is [cancelled](https://store.steampowered.com/news/group/4145017/view/696530069632320391). The next is 14 to 21 June 2027. A game may join only once, with a demo.
  - **Steam rules:** a [US$100 fee](https://partner.steamgames.com/doc/gettingstarted/appfee), 21 days between paying and release, a Coming Soon page for two weeks, and a [form about AI-made content](https://partner.steamgames.com/doc/gettingstarted/contentsurvey).
  - **Malaysian support:** [MDEC's Digital Content Grant](https://www.mdec.my/grants/dcg) for 2026 is closed, and [RM34 million](https://bernama.com/en/general/news.php?id=2643089) is set aside for 2027. The [SEA Game Awards](https://www.levelupkl.com.my/awards) took entries from 3 June to 3 July in 2026.
  - [Game UI Database](https://gameuidatabase.com) can help with menus.

**Look**, from two sets of art references ([one](https://x.com/Abdraza33602160/status/2136188227497431235), [two](https://x.com/aoteman1can/status/2137980720794517566))

- Keep the game's own look. Morning mist and layered dusk hills are done (31 December 2026). Still to do: measure the cost on the phone and the Deck.

**Leave out**

- The [Ghost of Tsushima prompt](https://x.com/semichenkko/status/2135860940532834412). It asks for slow Blender renders with 4K to 8K surfaces, far too heavy for a browser game on a phone or Deck, and for a Japanese village.
- The other 13 repos. Several need Unity or another engine. The Hunyuan sound tool's licence excludes the EU, the UK and South Korea, so it is unsafe for a worldwide Steam release.

### Writing across eras

First pass done on 30 December 2026 (`surat.js`): a real pitis inscription, the sea laws, a captain's cargo list, the first line of a prayer book, and Melaka's name on the map. Each shows Jawi, a Rumi reading and the meaning. **Ask someone who reads Jawi to check the spelling before release.** Six letters, signs and royal documents were added on 31 December 2026. Use Jawi for Malay letters, scrolls and royal documents in 1511 Melaka. Check period spelling and evidence for local signs against historical sources. Match other scripts to the writer and context. In 2026, use modern Rumi for Malay signs, phone messages and documents. Keep the interface in English or Rumi Malay and show a readable version in the chosen language when players inspect historical writing.

### Maritime exploration in 1511

Done on 30 December 2026: a sail for the sampan (`sail.js`), and his own lancaran with jetties, trade, crew, upgrades, cannon fights, boarding and robber hunts (`kapal.js`, `dock.js`, `battle.js`). Currents, capsizing, a second ship and Muar were added on 31 December 2026. Not started: a chart that reaches Muar, more ports and a fleet. The ship uses its own light physics (`float.js`), so Jolt is not needed for now.

- **Navigation and trade.** Sail traditional Malay vessels using wind and currents, dock at ports, explore islands, fish and trade goods.
- **Naval combat and crews.** Explore cannon battles, boarding enemy ships, recruiting and managing crews, upgrading vessels and owning a fleet.
- **Ship physics.** Keep lightweight sampan physics. Evaluate [Jolt Physics JS](https://github.com/jrouwe/JoltPhysics.js) for larger vessels, including buoyancy, cargo balance, collisions, capsizing and sinking. Benchmark on PC, Steam Deck and mobile before adopting it.

## Longer-term ideas

The opening tests personal choices under Portuguese bombardment while preserving the historical outcome. Its sister, sampan and orders are fictional. A compact, replayable infiltration is a candidate for commercial validation. Character identity, mission design, engine choice for a commercial release and production scope remain open. Treat ideas as proposals until selected.

## Source map

| File under src | Responsibility |
| --- | --- |
| main.js | Input, camera, walkable areas, scene setup and frame loop |
| craft.js | Seeded random numbers, procedural materials and geometry batching |
| town.js, market.js | Quay, buildings, piers and market goods |
| boats.js, grove.js | Fleet and vegetation |
| life.js, crowd.js, lamps.js | People, birds, reactions and lamps |
| volley.js, mission.js | Shot timing, objectives, story branches and interface |
| raid-props.js, raid-fx.js | Keris, sampan, gunship, water, smoke, debris and flames |
| light.js | Sky, water, shadows, reflection, postprocessing and render size |
| performance.js | Frame timing and automatic or fixed render scale |
| sound.js | Web Audio ambience, steps and volley cues |
| shell.html | Interface and in-game controls |
