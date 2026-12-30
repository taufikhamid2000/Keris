# Project brief

Keris is an original game about a 26-year-old man in 2026 who inherits a family keris and lives as his ancestors in Melaka in 1511. Keris Lab is a small independent experiment to test whether the waterfront feels worth exploring and can run well on accessible hardware. The current build includes a walkable environment and an optional timed opening called The Third Shot.

## What to preserve

- A first view with an active market on the left and a ship and sunlit water on the right. The user liked the existing visual direction. Golden hour, daylight, the three viewpoints and the open exploration loop all matter.
- A portable offline build for a solo developer using a Windows Steam Deck OLED with an external display, keyboard and mouse. Keep touch and gamepad support usable. The project currently needs no paid service or external asset download at runtime.
- A separate codebase. The existing game and map remain independent. The prototype uses original, stylised visual interpretations of maritime Southeast Asia. Accuracy of individual buildings, clothing and ships is unverified.

## KIV

- **Consider a PC-first Steam release.** Keep one codebase with three performance profiles. Allow richer graphics and simulation on PC, balance quality and frame rate on Steam Deck with controller support, and keep mobile lightweight with touch controls. Retain the browser build for rapid testing. Benchmark demanding features such as ship physics on each platform before choosing defaults. The three profiles are done (29 December 2026, `jetty/src/profile.js`) but not measured on real devices. The Steam release itself is on hold.

- **Get the game ready to sell on Steam.** All on hold.
  1. **Saving.** Keep his place, money, items, the time of day and progress. Today only settings, silat skill, best scores and the finished opening are kept.
  2. **Menus.** Add a main menu, pause, settings and quit. Do this one first, since it helps the current game too.
     - Open pause with Esc, a controller button or a small gear on phones. The gear replaces some of the corner buttons.
     - Put the full list of controls under Settings, for the keys, touch buttons or controller in use. Phones have no list today.
     - Gather sound, graphics, sharpness, day speed and language there. The map goes back to being only a map.
     - Replace the controls box at the start with one hint at a time, shown when it is needed and gone once he has done it.
  3. **Controller.** Make the whole game playable without a mouse, menus included, and test it on a real controller and the Deck.
  4. **Enough to do.** Decide on a goal, a story and an ending or a loop worth paying for.
  5. **Windows app.** Wrap the same code as an `.exe`, for example with Electron, and keep the website. Steam installs a folder, so no installer is needed. Try a test build on the PC and the Deck first.
  6. **Asset rights.** Check every asset in both games before selling: models, surfaces, skies, people, clothes, movements, sounds, fonts, icons and code libraries. For each, record the source, the licence, whether a paid game may use it and any credit needed. Start from `jetty/ASSETS.md`, `jetty/MOVES-LICENSE.txt` and `THREE-LICENSE.txt`, and compare them with the files in `jetty/assets`. Replace anything unclear.
  7. **Steam Deck.** Aim for Valve's Verified label and check its current rules first. Make all text readable on the 7-inch screen, carry on properly after sleep and wake, and measure the frame rate in the kampung by day. The owner's Deck runs Windows, so also test on SteamOS, through Proton first and with a Linux build if Proton gives trouble.
  8. **Public code.** Decide whether to make the GitHub repository private before release.

- **Set the modern story in Kuala Lumpur in 2026.** Place Tok’s house in Kampung Baru, with the KL skyline visible beyond the traditional homes. Keep the first-person view. Phases 1 and 2 are done. The other two are on hold.
  1. Open the study door and let Aiman explore the rest of Tok’s house. Done on 29 December 2026.
  2. Extend the walk to the porch, front yard and neighbouring houses. Done on 29 December 2026.
  3. Add nearby KL streets and shops.
  4. Explore how the keris could take Aiman from KL to his ancestor’s location in Melaka in 1511.

- **Split the giant functions.** On hold until the owner says so. In `jetty/src`, `fight.js`, `masjid.js` and `rooms.js` each have one function of about 800 lines. Start with `fight.js` when work begins on Health and Strength. Run `npm run test:fast` before and after, and add tests for the masjid and the palace rooms before splitting those.

### Character progression and physique

On hold. All numbers below are starting points for playtesting.

- **Attributes and HUD.** Build on Health and Stamina, add Focus and track Strength. Try levels 1–100. Show three small meters for Health, Stamina and Focus that fade when full and idle. Focus could briefly slow combat, highlight threats and objects, improve throwing accuracy or reveal ancestral memories.
- **Training and recovery.** Let ordinary play count. Try gym sessions and cycling in 2026, silat, rowing and physical work in 1511, and running and swimming in either era. Reading, meditation and prayer could train Focus. Sleep and meals restore depleted meters. Protein supports muscle growth alongside training. Use diminishing returns for repeated activities.
- **Optional loss of conditioning.** Track inactivity per attribute in played days only. Allow three days off, then try daily losses of 1% on days 4–7, 2% on days 8–14 and 3% thereafter. Retain at least 75% of each peak and retrain at twice the normal rate up to that peak. Keep learned techniques permanently. Allow players to disable decay.
- **Visible physique.** Track muscle mass and body fat independently on 0–100 scales. Let exercise, diet and inactivity gradually change appearance. Explore Three.js morph targets once clothing and animations can adapt without clipping. Give Aiman and each ancestor separate physiques while sharing learned skills and Focus across eras.
- **Strength and movement.** Strength helps melee attacks, grappling, carrying and climbing. Base acceleration, jumping and agility on power relative to body weight and training. Greater weight could increase stamina costs and landing impact. A muscular player who trains for parkour should still be fast.

### Appearance shop

On hold. Build saving first, so nothing he buys is lost.

- **Where and how.** A cloth trader or tailor in Upeh, paid in pitis only. No real money.
- **First pass.** Colours for his shirt, sarong and headcloth, keris hilts and sheaths, and colours and patterns for the horse's saddle cloth and reins. Consider the elephant too.
- **Later.** Songket and batik patterns for his clothes, new saddle shapes, and new clothing shapes such as a tengkolok or baju. New clothes must follow every animation without clipping. Hair, face and body belong with the physique work.
- **Clothes that matter.** Try fine cloth that makes palace guards less suspicious and plain cloth that blends into a crowd.
- **Open question for the owner.** Does each ancestor have their own clothes, or do they share a wardrobe? The suggestion is their own.

### Writing across eras

On hold. Use Jawi for Malay letters, scrolls and royal documents in 1511 Melaka. Check period spelling and evidence for local signs against historical sources. Match other scripts to the writer and context. In 2026, use modern Rumi for Malay signs, phone messages and documents. Keep the interface in English or Rumi Malay and show a readable version in the chosen language when players inspect historical writing.

### Maritime exploration in 1511

On hold. Build on the existing sampan controls.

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
