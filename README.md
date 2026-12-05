# Keris

A stealth-parkour browser game set in Malacca, 1511. You are a Pendekar sent to silence the Portuguese Kapitan of the bridge battery, then slip out by the jetty. Procedural geometry only, built with three.js.

**Live:** https://keris.taufikhamid.com (desktop keyboard and mouse, or phone in landscape)

![Title screen](docs/title.png)
![Gameplay](docs/gameplay.png)
![Mata Helang vision](docs/mata-helang.png)

## Controls

| Key | Action |
| --- | --- |
| W A S D or arrow keys | Move |
| Shift | Run (louder) |
| C or Ctrl | Crouch (quieter). Ctrl+W closes the tab in most browsers, so C is the safe choice |
| Space | Jump, or climb a ledge in front of you |
| Mouse | Look (pointer lock) |
| E or left click | Tikam: keris takedown from behind, or on a stunned or parried guard. In a fight, tap for a strike, or hold and let go for a heavy strike |
| R or right click | Parry: press just before a guard's strike lands (his marker flashes white) to stagger him |
| X | Roll: dodge a strike or break away from a crowd |
| Q | Use the tool in hand: pisau lempar (6 knives, stuns a guard or clatters to distract), batu (8 stones, guards within 14 m of the landing go and look), serbuk lada (2 handfuls, blinds every guard within 4.5 m for 3.5 s, even mid-fight) |
| Hold Tab | Tool wheel: the game slows, move the mouse to pick, let go to take it; 1 / 2 / 3 pick directly |
| F | Carry the nearest body, or drop it. Drop it inside a haystack or bush to hide it |
| E by a horse | Mount it. WASD rides (camera-relative), Shift gallops (loud), E gets down |
| Walk into a river, pool or the sea | Swim (slower than walking; Shift is faster but splashes). Hold Ctrl or press C to dive: unseen and silent for 8 s of breath. Swim to a bank to walk out; Space beside a jetty, deck, prahu or the anchored ship climbs aboard (walk off the side to jump back in); E by a sampan climbs in. Diving takes you under jetties and bridges. The anchored ship has a crew of three on watch (two on deck, a lookout on the aft castle) |
| E by a sampan | Board it. In the boat, WASD steers (camera-relative), Shift paddles faster, G paddles to the map marker by water (G or steering stops), E beside a bank or jetty goes ashore. On the open map, H whistles for your sampan (or your horse, whichever you rode last) and it paddles to the nearest water |
| V | Mata Helang: shows guards, their vision cones and the target through walls |
| Esc | Pause: map (Peta), gear (Kelengkapan), skills (Ilmu), journal (Kitab) and mission (Hikayat) tabs; Q / E or the arrow keys switch tabs |

Peta (map): only ground you have come within about 18 m of is shown; the rest stays dark. The objective, the escape and you are always marked. What you have explored on a mission is saved and kept on every later attempt (Reset progress clears it).

Guard chatter: guards you are close enough to overhear talk as subtitles. On patrol they grumble about the heat and the mission; they call out when they hear something, spot you, search, give up, find a body, or are hit by a knife or pepper. Shouts carry further than idle talk, which is a hint of who is near.

Kitab (journal): a page for each place reached (nine, from the harbour jetty to the summit shrine), each tangkal found and each mission completed. Read it from the main menu or the pause menu. Places are saved as you reach them; tangkal and mission pages follow from what the save already records.

Pantun passwords: Malay hired men keep four gates for the Portuguese (the south end of the bridge, the kampung's north gate, the old trail out of the hutan, the first stair of Gunung Ledang). Walk up and press E: the penjaga pintu speaks the first couplet of a pantun and you pick the second from four (1-4, W / S and E, mouse, d-pad and A, or tap; X steps back; the world holds still while you choose). The right answer waves you through and disguises you for 20 s, so guards within 40 m of that gate are much slower to spot you; a wrong one makes him shout, and guards within 24 m come to look (he keeps shouting if you come back). Which pantun each gate asks rotates every attempt. Pairs of hired men rehearse the six passwords in quiet corners of the map; stay within about 10 m for all four lines to overhear one. Overheard (or rightly answered) pantun are saved, marked at the gates, and written in a Pantun section of the Kitab. All six verses are original.

Ilmu (skills): each completed mission gives 2 skill points, and a Ghost rating on it 1 more. Spend them from the main menu or the pause menu on nine upgrades in three branches (Bayang: quieter steps, slower to be spotted, longer breath; Silat: wider parry window, an extra health point, faster recovery; Helang: 3 more knives, longer knife stun, leap takedowns from 10 m). Unlearn all gives the points back; Reset progress clears them with the missions.

Tangkal (amulets): one is hidden on each mission, a gold pendant turning above a haystack or bush in the target's part of the map (E to take it). Found ones are kept even if the mission fails; wear one at a time from Kelengkapan in the pause menu. Harimau: quieter footsteps. Kancil: slower to be spotted. Besi: 2 more knives. Buaya: longer breath. Puteri: health returns sooner.

Hikayat (your tale): the game keeps a short log of each attempt (places reached, takedowns and how they were made, knives, stones and pepper, times seen, bodies found and hidden, hiding, swimming and diving, sampans and horses, wounds and the objective) and, when it ends in a win or a fall, retells it on the result screen as a short tale in the cadence of the old Malay hikayat ("Sebermula...", "Maka...", "Hatta..."). The wording is picked by a seed from that attempt and the tone follows how it went: a ghost run, a bloody one, a messy one. Copy tale puts it on the clipboard; the last tale for each mission is kept in the save and shown under Hikayat in the pause menu.

Wayang kulit: the sixth mission, The Battery Retold, is the night of the Bridge Battery told again by a dalang as a shadow play. The world is drawn as flat ink silhouettes on a warm, backlit kelir (the normal look comes back on any other mission). The harbour's lanterns stand in for the blencong: within 6 m of one your shadow is thrown large on the screen (a hint says so), and guards see you from further and fill their meter faster. The dalang narrates the start, the Kapitan's fall, being spotted and every kill, and ends the tale three ways: unseen and sparing (the ghost tale), seen but merciful, or bloody (three or more kills besides the Kapitan).

Masjid (a quiet mission): "Masjid: The Warkah" is a non-lethal errand through a Melaka lane-town at dusk, on its own small map (`src/game/masjid.ts`). The penjaga of the old timber masjid (three stacked atap roofs, a verandah, a washing pond by the south gate, a beduk house in the corner of the yard) has left a sealed warkah beneath the beduk house for the Sultan's envoy. Cross the watched streets, take it up, and carry it to the jetty; one raised alarm loses it. The compound is a sanctuary (`LevelDef.sanctuary`): inside its low wall the knife, stones, pepper and every takedown or strike are switched off (the prompts go too, and a tool press shows a short toast), and the guard navigation grid keeps a hole there (`keepOut`), so patrols stay on the streets and never enter or climb in. All the tension is in the approach and the way out. Its Kitab places (the masjid, the washing pond) and Tangkal Merpati belong to this mission only (`PlaceDef.level`).

Pasang surut (tides): the sea and the river rise and fall on a 4½-minute cycle of play time, starting at a different point on each mission (the harbour opens on the last of the ebb, the kampung missions near high water). The gauge under the compass shows the state (Air surut, Pasang naik, Air pasang, Air turun) and an arrow for rising or falling; Peta and Hikayat in the pause menu give the level and the time to the next turn. At low water a strip of mud is bared along the sea shore and inside both river banks: you can walk it, a way along the shore and the banks away from the patrols, but mud is slow and your steps carry further. Guards never set foot on it. At high water the river runs over its banks, so the ground right by the water (under the stilt house on the north bank, west of the bridge) turns to swimming, and a swimmer can climb a little higher onto decks and hulls. The jetties, decks, starts and exits are dry at every tide.

Dua pemain (two players): pick Dua pemain on the title screen to host a room. It shows a four-letter code and a link like `/kapitan?room=ABCD`. A friend opens that page on a phone and plays the Kapitan. They get a live top-down map of the mission with every guard on it, and they see you only where a guard sees you right now, or a dashed mark where you were last seen. The Kapitan has three powers, each with a limit: up to 3 pelita per attempt, one every 15 s (guards spot you 1.8x faster within 6 m of one); Hantar, which sends a guard to go and look at a spot (one order every 10 s); and the kentung alarm drum, once per attempt, which puts every free guard on edge for 10 s. Your game is in charge. It checks every command, allows one Kapitan per room and limits how often commands can come in. Both screens show whether the other player is connected, waiting or lost. If the link drops you just play on alone, and you can end the session from the room card or the pause menu. Messages go over Supabase Realtime broadcast only, with no tables or database writes. It needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the project's anon or publishable key). If either is missing, the button and the `/kapitan` page are left out.

Alam ghaib (the spirit world): Mata Helang also opens the semangat layer, a pale green-gold haze with fireflies and kemenyan smoke, and shows the hidden paths of the orang bunian: stepping stones across the river between the plank and the kampung jetty, a stair over the kampung's north fence into the hutan, floating steps beside the falls from the pool up to Gunung Ledang's second ledge, and a vine bridge round the scouts' camp, high enough to pass over the huts. They are solid only while Mata Helang is open (or while you are still standing on one after it closes; nothing refills then). The vision now costs semangat: the meter under the alert bar drains in about 16 s and refills in about 9 s, it cannot be reopened below a quarter, and in the spirit layer you walk 15% slower (guards see you as before). Tunables are `SEMANGAT` in `src/game/ghaib.ts`. The puteri of Gunung Ledang judges every mission won: guards stunned or blinded and left alive and an unseen pass count for you, kills (not the mission's target) and alarms against. Her verdict is a short "Bisikan puteri" on the win screen, and the running total (restu, saved) brings a blessing at +8 (brighter paths, semangat drains 30% slower) or her displeasure at -8 (the paths flicker). Two Kitab pages under Ghaib explain it.

Penjara (the Portuguese cells beneath the fort): a mission on a map of its own, far west of the shared Malacca map, defined in `src/game/levels/penjara.ts`. The level is drawn as a character grid and turned into stone walls (rock terraces too tall to climb), so corridors, cells, guard rooms and a gate hall need no new engine code. Drop into the yard, go down by the gate or the jailer's back door, find Pak Long Hasan in the deepest cell, then escape through the grating behind it and along the old drain to a landing on the river. The engine's `steal` objective stands in for unlocking his cell; the cell block is lit by a few lanterns only, and the guards grumble about the damp (barks) while the Kitab gains two places, a hikayat page and Tangkal Rantai.

A controller works too (Xbox, PlayStation, Steam Deck, via the browser Gamepad API): left stick moves, right stick looks, Cross/A jump/climb (in a fight: roll), Circle/B carry or drop (in a fight: parry), Square/X tikam / strike, Triangle/Y Mata Helang, L1 use tool, R1 tap to switch tool or hold for the tool wheel (right stick picks), L2 crouch, R2 or L3 run, d-pad left / right switch tool, Options pause. On menus the d-pad moves between buttons and A or Start picks one; in the pause menu LB / RB (or d-pad left / right) switch tabs; any button gets past the start screen, and A or Start skips the intro.

Kota Batu: the last mission, a Portuguese stone fort on the hill above the harbour (`src/game/kota.ts`, on a map of its own far north of the shared one). Take the council's war map from the roof of the three-tier keep and leave over the sea wall to the jetty. Rock walls with a gatehouse between two bastions, an outer ward (barracks, armoury, cannons), an inner gate that does not line up with the first, a courtyard with a well, and about twenty guards: ground patrols, wall walks, bastion roofs and the keep's own roofs. Loud way: through the gate and both wards. Quiet way: up the west crags (two 2.4 m tiers) onto the wall, or over the collapsed stretch of the north wall. Clever way: the sally port in the west wall, hidden behind a bush and a haystack; stones and pepper draw the sentries off. Three Kitab pages belong to it.

Hide in haystacks and bushes to disappear from view. A takedown made while you are hidden in cover leaves the body hidden too. Being seen is a fight, not an instant loss. An alert guard in reach winds up a strike (his marker grows and flashes white): parry it to stagger him and finish him with E, or roll clear. Open strikes take three hits per guard; a heavy strike (hold E, then let go) is slower and can be cut short by a blow, but deals double and always staggers him, so the next strike kills. Otherwise at most two guards swing at once, and you can take three cuts; health comes back slowly once you break away. On a mission that must stay unseen, the alarm still ends it.

- Connected world: the mission maps are linked by walkable gates (`src/game/worldgraph.ts`). Walk into a gate and the next map loads in place, without going back to the title; the Peta map marks each gate and lists them under "Laluan", naming the destination only once you have been there ("Jalan ke ...?" before).
- Pause map side panels (`src/components/MapSide.tsx`): the legend left of the Peta map; right of it the mission objectives, the Kitab places on this level ("Not written yet" until reached) and a % explored figure from the fog grid (`exploredFraction` in `src/game/fog.ts`). On narrow screens they stack under the map.

## Playing on phone

Touch controls appear on touch devices (detected by `pointer: coarse`, not user agent). Tap to start, then New game or Continue, which requests fullscreen and a landscape lock where the browser allows it. Portrait shows a "rotate your phone" prompt and pauses.

- Left thumb: floating joystick. Push to the edge to run (louder).
- Drag the right side: look.
- Five context-sensitive buttons: Action (Tikam, Strike, Carry or Drop, whichever fits the moment, label shown), Defend (Parry when a blow is incoming, otherwise Roll), Jump/Climb, Tool (tap to use the tool in hand, hold to switch) and Crouch (toggle), plus a small Mata Helang button and a pause button beside each other at the top. Multi-touch works, so you can move, look and press at once.
- Phones default to a lighter quality tier (pixel ratio capped at 1.5, no antialiasing, smaller basic shadows, shorter fog, 5 real lantern lights). Force it with `?quality=low` or `?quality=high`. `?touch=1` or `?touch=0` forces the control scheme.

![Phone title screen](docs/mobile-title-667x375.png)
![Phone gameplay](docs/mobile-gameplay-667x375.png)
![Phone gameplay, wider screen](docs/mobile-gameplay-844x390.png)
![Phone pause menu](docs/mobile-paused-667x375.png)
![Rotate prompt](docs/mobile-portrait.png)

Checked with `node scripts/mobile-check.mjs <url>` (headless Chromium, touch emulation at 667x375 and 844x390). Real-device framerate is untested: it only ran in software-rendered headless Chromium, so the quality tier is a best guess. iPhone Safari does not allow page fullscreen or orientation lock, so rotate manually there.

## Saving progress

Progress is saved in your browser's localStorage under the single key `keris:save` (versioned, with a migration path). It is per browser and per device, and clearing site data erases it. Nothing is sent to a server.

- Saved: the last checkpoint and the mission it belongs to (mission start, or the target is down), best time and stealth rating per mission, and settings (quality, look sensitivity, invert Y). Continue resumes that mission even if another is picked on the title. Guard and alert state is never saved, so Continue rebuilds the world with guards on patrol.
- One map of Malacca: the harbour on the sea, a river, and Kampung Hulu on the far bank, crossed by a guarded bridge or a narrow unguarded plank on the west side. Rivers are water nobody walks through except on a deck (bridge or jetty), for the player and the guard nav grid alike. The sun's shadow follows the player and the lantern lights move to the lanterns nearest the camera, so the bigger map costs no more to draw.
- North of Kampung Hulu, through two gates in its fence, lies the hutan: dense jungle with trails, ferns, bushes to hide in, and a Portuguese scout camp in a clearing (the Jungle Camp mission). Trees block sight and cannot be climbed.
- Beyond the hutan rises Gunung Ledang: five rock tiers, each a climb, with stone stairs up every south face (a horse can ride them to the summit), a waterfall down to a pool at the foot, guards on every ledge, and a shrine on the summit (the Gunung Ledang mission). Mist thickens as you climb.
- Gua Lanun is a pirate lair in a sea-cave, on its own pocket of ground far east of Malacca (`src/game/guaLanun.ts`): lanun have taken the Sultan's tribute and hold the gold casket on their chief's ledge. The engine has no roofed space, so the cave is faked: tall rock blocks carved out of a grid leave a narrow winding cleft (with a side spur and niches to hide in) and a round cavern, `gloom` darkens the fog and sun, and torches are the only light. The cavern holds the pirates' camp and huts, a lagoon with a dock, sampans and two prahus, sentries on the cleft, the camp, the shores and a lookout shelf; take the casket (E) and leave by the plank landing on the lagoon's east shore (a sampan will do). The pirates have their own chatter (`barkLines` in `src/game/barks.ts`) and two Kitab places; Kitab places carry an optional x range so the old z-only tests stay on the Malacca map.
- Horses stand by the Bridge Battery start, on the north river bank and at the Kampung Hulu gate. Riding is fast but you sit high and a gallop is as loud as a sprint; no climbing, takedowns or carrying from the saddle, and horses cannot cross the river except by the bridge.
- Jelajah Melaka has eight boats moored a few metres off the banks, nearest the start first, in four kinds built from boxes and shells (`makeBoatHull` in `engine/shared.ts`): the plain sampan (the loaded model when it is there), a fisherman's with net and basket, a ferry with a mat canopy, and a merchant's prahu with cargo, a mast and a mat sail. A few boatmen (`src/game/boatmen.ts`: a fisherman, a ferryman with a passenger, a prahu merchant; they paddle the rivers and shore, feel for the banks, and give way) are kept round the player, one at night. T beside a boatman (from the bank, or from your own sampan lying still alongside) talks and trades: each kind has its own shop (`sampan_nelayan`, `sampan_tambang`, `prahu_saudagar` in `trade.ts`). Sitting still in your own sampan, "Sell from the hold" in that talk sells goods and food from the petak at 80% of the price, three to a buyer. The sampan floats where the terrain is deep enough to swim and nothing stands in the water (`worldFits` in `engine/boats.ts`); a marker is reached by a water route over a 6 m grid (`planWaterRoute`), under the town bridge but not through jetties or hulls.
- Sampans are moored on the river (by the harbour bank, at the kampung jetty, and at the east end). In one you sit low and paddle quietly, out of reach of guards except from the bank; boats slip under the bridge and the plank but not through the jetty. On the kampung missions, pulling up at the river jetty in a boat counts as the escape.
- Three missions on it, picked on the title screen: The Bridge Battery (the harbour), Kampung Hulu and The Battery Plans. Each is a data definition in `src/game/levels.ts` that sets its own guards, start, exit and wording on the shared world. Objectives are reusable pieces: `kill` (the guard marked as target) or `steal` (take an item with E), plus an optional `undetected` rule that fails the mission on any alarm. Harbour missions end at the sea jetty, kampung ones at the river jetty.
- Start screen: "Press any button" ("Tap to start" on touch), then a main menu over a slow harbour camera drift: Continue (only when a save exists), New game, Settings, Controls and Credits. Settings has look sensitivity, invert look, Kurangkan gegaran (reduce camera shake; also on when the system asks for reduced motion), Reset progress (with a confirm step) and an export/import save code (base64 of the JSON, validated on import).
- `?quality=low|high` in the URL beats the saved quality for that session without changing it.
- Corrupt, unrecognised or newer-version data falls back to defaults, and if storage is blocked the game runs with in-memory progress.

Checked with `node scripts/save-check.mjs <url>` (headless Chromium, desktop and touch) plus unit tests in `src/game/save.test.ts`.

## Languages

Malay is the default; English is chosen in Settings (saved as `settings.lang`). To add a string, put a dotted key in both `MS` and `EN` in `src/game/i18n.ts` (`{name}` placeholders allowed; a test checks the two match), then call `const t = useT(save.settings.lang)` from `src/components/useT.ts` and use `t("your.key", { name })`. Only the settings panel, pause menu and title buttons are migrated so far.

## Stack

Next.js 16 (App Router), React 19, TypeScript, plain three.js in a client component, Vitest, ESLint, GitHub Actions CI. No backend.

## How it works

Game rules are pure functions in `src/game/logic.ts`, separate from rendering, so they are unit tested.

- **Vision:** a guard sees the player only if the player is within range, inside the cone half-angle, and an analytic ray-vs-box test finds no tall occluder in between. A hidden player is only seen at very close range.
- **Detection meter:** a 0..1 value per guard. It fills faster when the player is closer, running, and decays when unseen. Crouching slows it.
- **Guard state machine:** `patrol -> suspicious -> alert -> search -> patrol`. A meter above 0.25 or a heard noise makes a guard suspicious, a full meter makes it alert (and alerts nearby guards), losing sight for 3 s starts a search, and searching ends after 8 s.
- **Noise:** crouching, walking and running have different noise radii. Thrown knives that miss make noise where they land.
- **Takedown:** needs you within 2 m, behind the guard (or the guard stunned), and the guard not alert.
- **Body discovery:** a guard whose cone sees a downed guard fills a body-awareness meter (faster when close). Past 0.3 it goes to investigate; at full it raises the alarm at the body. A body inside cover is only seen at about 1.8 m, so hide them. Hay on a patrol lane is still risky.
- **Pathfinding:** `src/game/nav.ts` (pure, no three.js) rasterises the level colliders into a 0.5 m layered grid: ground (including the open space under stilt houses) plus one layer per rooftop height. A* with octile moves and no corner cutting runs over it, and the result is string-pulled into a few waypoints. Guards use it for patrol legs, investigating noises and bodies, chasing, searching, and returning to patrol. Re-pathing is throttled (goal moved >1.5 m, at most every 0.4 s, refreshed every 4 s). Stuck detection escalates replan, snap to the nearest walkable cell, then the old straight-line movement. An unreachable target gives a partial path to the closest reachable point.
- **Climbing guards:** the grid has explicit bidirectional climb links wherever a surface is 0.6-3.7 m above another with a clear column (ground to roof, or a lower roof as a stepping stone). A guard paths to the nearest link, then follows its keyframes up the wall face and over the lip, slower than you. Guards have gravity, so they drop back down if they walk off a roof.
- **Debug overlay:** in `npm run dev` only, F3 draws the nav grid per layer, climb links (magenta) and each guard path (yellow, red if the goal is unreachable). It is not built in production.
- **Stilt houses:** the body of a house is raised above head height with thin post colliders, so you and guards can walk and hide under the floors while walls and roofs stay solid.
- **Lighting:** dusk hemisphere and ambient fill, 17 lantern point lights along the lanes, and light fog. Mata Helang lowers the fill and tints the fog blue for contrast.
- **Level:** `src/game/level.ts` builds stilt houses, atap roofs, kampung lanes, a three-tier palace, a harbour and a jetty from boxes and cones. Collision is circle-vs-box push-out; ledge climbing lerps onto a box top.

Tests (`src/game/nav.test.ts` too) cover A*, climb links, unreachable goals, re-path throttling, stuck handling, the vision cone, line of sight, detection meter, noise, behind check, the guard state machine, stilt colliders, climb planning and body discovery (`npm test`).

## How I use AI

This was built with Claude Code, which wrote the code, tests and this README from my spec. What was checked: lint, typecheck, unit tests and the production build all pass, and a headless Playwright run loaded the page, started the game, walked the player, toggled Mata Helang and captured the screenshots above with no console errors. I have not playtested it thoroughly by hand, so expect balance and feel issues.

## Rough edges

- Guard pathing and climbing are new and only lightly playtested. Climbs are keyframed, not skeletal animation. The grid is fixed at load, so guards ignore dynamic changes, and very tall roofs (over 3.7 m, such as the tower top) are unreachable for them. `npm run smoke:ai` (needs a running build) puts the player on a roof and checks a guard climbs up; it fast-forwards game time, so it takes a few seconds.
- Art is low-poly primitives, no audio, no in-game quality toggle (URL parameter only). The takedown (E) and carry (F) buttons are checked to send their keys, but their outcomes were not tested on touch.

## Local dev

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint && npm run typecheck && npm test && npm run build
```

Browser checks need a running build (`npm run build && npm start`):

```bash
npm run check:browser                                  # all: intro, save, combat, boat, mobile, ai, shots
npm run check:browser -- http://localhost:3123 save ai # pick a URL and checks
```

They run 3 at a time (`CHECK_JOBS=n` to change) on the real GPU through ANGLE/D3D11, about 30 s for the full set. Set `KERIS_GL=swiftshader` for software rendering on machines without a GPU (much slower). Screenshots from these runs go to a temp folder; run `node scripts/shots.mjs` on its own to refresh `docs/`.

## Credit

Inspired by the stealth genre. Not affiliated with Ubisoft. Setting and story draw on my earlier Malacca 1511 prototype.

## Chapters

The game is growing into six chapters of Malaysian history (prehistory, Melaka 1511, Merdeka 1957, Malaysia 1963, 1969, 2020); see `docs/STORYLINE-DRAFT.md`.
Only chapter 2 (Melaka 1511, all current missions) is playable; the chapter list is in `src/game/chapters.ts` and progress is derived from the save.

## License

MIT, see [LICENSE](LICENSE).

The Kitab labels every entry Fakta (history, cited), Legenda (tradition) or Rekaan (invented for the game), and lists its Sumber when it has any.

Where things live in the code: [docs/CODEMAP.md](docs/CODEMAP.md).
