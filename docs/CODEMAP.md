# Where things live

## The engine: `src/game/engine/`

One class, `Game`, spread over files by system. `index.ts` holds its state (every field), the constructor and
starting, pausing and ending. Each other file exports an object of methods that `index.ts` adds to `Game`, so any
system calls any other as `this.method()`.

| File | What is in it |
| --- | --- |
| `index.ts` | State, constructor, start / pause / end, small getters |
| `types.ts` | What the screen is told (`HudState`, `MapState`, ...) and the callbacks |
| `shared.ts` | Tunables (`MAX_HP`, `BOAT`, `FISH`, ...), shapes of guards, horses and boats, small builders |
| `loop.ts` | One step of play (`update`) |
| `render.ts` | Camera and drawing a frame |
| `input.ts` | Keyboard, mouse, touch, controller |
| `hud.ts` | What the screen shows: prompts, meters, context buttons |
| `spawn.ts` | Resetting a level, making guards |
| `travel.ts` | Moving between levels |
| `openWorld.ts` | Loading, unloading and dressing the open map |
| `opening.ts` | Intro cutscene, title camera |
| `objectives.ts` | Objectives, loot, amulets, journal, run verdict |
| `guards.ts` | Guard senses, thinking, patrol, chase |
| `combat.ts` | Roll, parry, strikes |
| `stealth.ts` | Takedowns, silat locks, carrying bodies |
| `tools.ts` | Knives, stones, torches, darts, pepper; each seen on its way from the hand; what a pickup leaves lying till the hand is there |
| `weapons.ts` | Wallet and weapon in hand |
| `climbing.ts` | Jumping, climbing, map edges |
| `water.ts` | Swimming, tides, mud |
| `boats.ts` | Boats |
| `horses.ts` | Horses and the elephant |
| `talk.ts` | Subtitles, conversations, shops, bag |
| `jobs.ts` | Townsfolk's jobs: taking them, their steps, the HUD line and map marks (rules and data in `src/game/jobs.ts`) |
| `street.ts` | Street events near the player: a thief, a toll, a lost child (rules in `src/game/street.ts`) |
| `kenalan.ts` | The named people: where each is by the hour, their homes and figures (who they are in `src/game/kenalan.ts`) |
| `cerita.ts` | Story missions told in the town: the next one's teller, going to it, coming back beside them (who tells what in `src/game/cerita.ts`) |
| `townsfolk.ts` | Crowds, riders, households |
| `village.ts` | Prayer, silat practice, torches |
| `wildlife.ts` | Animals and witnesses |
| `forage.ts` | Hunting and fishing |
| `sky.ts` | Day and night, weather, resting, lights |
| `map.ts` | Explored ground, travel stops, routes, auto-ride |
| `animation.ts` | Character models and animation; the obor in the left fist, the sumpit at the mouth |
| `coop.ts` | Two-player (Kapitan) |
| `debug.ts` | Testing hooks |

Adding a method: put it in the system file's object with `this: Game` as its first parameter and a written return
type (without one the types can turn circular). A new field goes in `index.ts`.

## The rest

| Path | What is in it |
| --- | --- |
| `src/game/*.ts` | Rules and data, mostly free of the engine and tested beside themselves (`name.test.ts`) |
| `src/game/ambience.ts`, `cueMix.ts` | The audio device, the town's loops and which effects play at once; the recipes are in `gameplayAudio.ts` (steps, splash, parry), `actionSounds.ts` (fights, guards) and `moveSounds.ts` (hooves, throws, climbs); the town's talk is in `murmur.ts` |
| `src/game/stamina.ts` | Stamina: the sprint (run pressed twice and held) on foot and on a horse, how long it lasts and comes back |
| `src/game/mantle.ts` | The player's body over a ledge and on landing: when the hands leave the edge, when each foot steps up, how far the knees give (`Poser.mantle`, `Poser.land` in `gesture.ts` put it on the bones) |
| `src/game/gesture.ts` | The player's hands over whatever clip plays, for what the library has no clip for: the obor held up, a throw, pepper flung, the sumpit raised, a pickup. Hands are sent to points and the arms bend to reach them (`Poser.reach`), the back bends and turns; bones by name, axes never needed |
| `src/game/talkCam.ts` | Talking face to face: where the camera stands (`faceCam` in `engine/render.ts` moves it), how long a line takes and what the speaker's hands do |
| `src/game/motion.ts` | Moving parts of buildings (flags, sails, hung lamps and cloth): a model part named `panji`, `layar`... moves by the table `MOTIONS`; add a line there and every model with that part moves |
| `src/game/levels/`, `levels.ts` | Missions |
| `src/game/strings/`, `i18n.ts` | All text, Malay and English |
| `src/components/` | The screens and HUD (React); `GameClient.tsx` is the root |
| `app/` | Pages and `globals.css` |
| `scripts/blender/` | Model and terrain builders |
