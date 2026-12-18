# Keris Lab

Explore a stylised interpretation of the trading port of Melaka in 1511. Walk the quay, slip between the shops to the back street, take the boardwalk inland to the palace hill, the mosque, the river villages, the paddies and the fishing beach, ride a horse, talk to the townsfolk, take on their jobs, or fly out to the ships. The market starts at golden hour, and time passes: an hour every two minutes, with night, lamps and the odd rain shower.

## Play

[Play in a browser](https://keris.taufikhamid.com/) or open the built HTML file in Chrome or Edge with WebGL 2 enabled. The file works offline.

Choose **Play The Third Shot** to try the optional opening. A cannon hits the pier. You have 21 seconds to cut a sampan loose, take the firing orders or attempt both. Approach either marker and press E or tap the action. Four outcomes are possible, and the ending card counts the ones you have found in this browser. Story sounds are captioned, so the opening also works with sound off. Flight and the view shortcuts are available in the peaceful market.

Click or press a key to start sound. For touch, drag the left stick to move and swipe elsewhere to look around. Escape or the question mark pauses and opens the guide, which also holds the language (Bahasa Melayu or English), look sensitivity and invert settings.

| Action | Keyboard and mouse |
| --- | --- |
| Start or retry The Third Shot | V |
| Cut the mooring or take orders | E |
| Talk, ride a horse or elephant, row a sampan, fish, get down or sleep in a house | E |
| Third person view | O |
| Strike, parry, roll | Click or J, right-click or K, L |
| Crouch and sneak | C or Ctrl |
| Throw a stone, pepper or a torch | X |
| Change what you throw | Q |
| Whistle for your horse | H |
| Lamp on or off | B |
| Eat (heals and restores breath) | Z |
| Bag and saddlebags | I |
| Pause, settings and language | Escape or ? |
| In a shop: choose, buy, sell, leave | ↑ ↓, E, X, Escape |
| Map | Tab or N |
| Jump, climb, dive in, climb out | Space |
| Dive while swimming | C or Q |
| Walk and run | WASD and Shift |
| Look | Drag or arrows. Click to capture the mouse and Escape to release |
| Market, pier, overlook | 1, 2, 3 |
| Fly, descend, ascend | F, Q, E |
| Skip to morning, daylight, golden hour or night | T |
| Sound, hide interface, reset | M, U, R |
| Frame rate and quality | P and G |
| Sound captions on or off | Pause panel |

On a standard gamepad, use the sticks to move and look. X starts or retries the opening and A interacts. On the ending card A plays again and B returns to the market. A also talks, rides, jumps and climbs, LB dives while swimming and clicking the right stick switches to third person. RT runs, Y toggles flight, the bumpers control height and B resets. Controller mapping depends on how the browser sees the device.

## Build from a checkout

Use Node.js 22 or 24 and npm. From the project directory run

```sh
npm ci
npm run build
```

Open `dist/index.html` or use `npm start` with Python 3 available as `python3`. The static server serves the dist folder on port 3000. Source checkouts generate the HTML locally.

## Verify

Run `npm test` to rebuild, test the quality controller, crowd reactions and story logic, then check the walking route and controls in headless Chromium. The browser smoke test needs Python 3 as `python` with the Playwright package and either Chromium on PATH or Playwright's Chromium. To install the latter on a development machine use `python -m pip install playwright` and `python -m playwright install chromium`. For just the timing tests use `node --test tests/performance.test.mjs`.

## Continue development

Read [HANDOFF.md](HANDOFF.md) first. Both coding assistants use [AGENTS.md](AGENTS.md). The [project notes](PROJECT.md), [progress](PROGRESS.md) and [decision record](DECISIONS.md) explain the scope.

The code uses Three.js under the [MIT licence](THREE-LICENSE.txt). The game generates geometry, textures, sounds and effects locally.
