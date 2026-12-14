# Keris audio

## Sounds in the game

All sounds are original to Keris and generated locally with Web Audio. There are no recorded
samples, remote audio requests or third-party sound files. The [project license](../LICENSE)
covers the generators and their output.

| Sound | Source | License |
| --- | --- | --- |
| Wind, shore, rain | [ambience.ts](../src/game/ambience.ts) filtered noise | MIT |
| Dirt footstep | [gameplayAudio.ts](../src/game/gameplayAudio.ts) low thump and noise scuff | MIT |
| Timber footstep | [gameplayAudio.ts](../src/game/gameplayAudio.ts) short tap and two plank resonances | MIT |
| Water entry | [gameplayAudio.ts](../src/game/gameplayAudio.ts) filtered spray and rising bubbles | MIT |
| Successful parry | [gameplayAudio.ts](../src/game/gameplayAudio.ts) impact and three ringing tones | MIT |
| Light hit | [actionSounds.ts](../src/game/actionSounds.ts) brief flick and dry impact | MIT |
| Heavy hit | [actionSounds.ts](../src/game/actionSounds.ts) crack and low thud | MIT |
| Takedown | [actionSounds.ts](../src/game/actionSounds.ts) cloth and muffled impact | MIT |
| Player hurt | [actionSounds.ts](../src/game/actionSounds.ts) impact with a falling note | MIT |
| Roll | [actionSounds.ts](../src/game/actionSounds.ts) two brushes and soft bumps | MIT |
| Guard notice | [actionSounds.ts](../src/game/actionSounds.ts) one soft wooden knock | MIT |
| Alarm | [actionSounds.ts](../src/game/actionSounds.ts) three lower, louder knocks | MIT |

The existing saved ambience switch controls all of these. The first gesture prepares eleven mono
effects at 22,050 Hz using under 300 KiB of sample data. Up to four play together through a shared
compressor. Guard warnings fade with distance. An alarm replaces a notice, and nearby guards
share the same warning while it plays. The knocks are invented for gameplay.
Footsteps use distance travelled. The maps have no material tags, so raised
collision surfaces count as timber and terrain or exposed mud counts as dirt.

## AUDIO-01 listening list

Claude reported [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) on the source pages
below. These are candidates only. None has been downloaded, heard or used. Ask the owner before
downloading and confirm the license at the source before use.

| Cue | First choice | Alternative |
| --- | --- | --- |
| Dirt | [bruno.auzet, barefoot path](https://freesound.org/people/bruno.auzet/sounds/720441/) | [Nox_Sound, mixed surfaces](https://freesound.org/people/Nox_Sound/sounds/490951/) |
| Timber | [Nox_Sound, barefoot takes on wood](https://freesound.org/people/Nox_Sound/sounds/543685/) | [SpliceSound, landings and scuffs](https://freesound.org/people/SpliceSound/sounds/369642/) |
| Water entry | [yurkobb, lake jump](https://freesound.org/people/yurkobb/sounds/280219/) | [Nox_Sound, three jumps](https://freesound.org/people/Nox_Sound/sounds/585744/) |
| Parry | [spycrah, short clash](https://freesound.org/people/spycrah/sounds/471095/) | [StarNinjas, clashes](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes) |

For a later three-line Malay audition, Claude suggested the Dalang's opening
(`wayang.line.begin.0`), warning (`wayang.line.spotted.2`) and lament
(`wayang.line.kill.2`) from [the bilingual captions](../src/game/strings/hud.ts).
Voice and music remain deferred.
