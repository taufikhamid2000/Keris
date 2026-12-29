# Keris Lab

Explore a stylised interpretation of the trading port of Melaka in 1511. Walk the quay, slip between the shops to the back street, take the boardwalk inland to the palace hill, the mosque, the river villages, the paddies and the fishing beach, ride a horse, talk to the townsfolk, take on their jobs, or fly out to the ships. The market starts at golden hour, and time passes: an hour every two minutes, with night, lamps and the odd rain shower.

## The jetty is the main page

Since 25 December 2026 [keris.taufikhamid.com](https://keris.taufikhamid.com/) opens a small foggy jetty in the new, realistic look. You can walk, run and look around. Source is in `jetty/`, asset credits in `jetty/ASSETS.md`. Everything below is about the full market game, which moved unchanged to [keris.taufikhamid.com/market](https://keris.taufikhamid.com/market/).

## Play

[Play in a browser](https://keris.taufikhamid.com/market/) or open the built HTML file in Chrome or Edge with WebGL 2 enabled. The file works offline.

Choose **Play The Third Shot** to try the optional opening. A cannon hits the pier. You have 21 seconds to cut a sampan loose, take the firing orders or attempt both. Approach either marker and press E or tap the action. Four outcomes are possible, and the ending card counts the ones you have found in this browser. Story sounds are captioned, so the opening also works with sound off. Flight and the view shortcuts are available in the peaceful market.

Click or press a key to start sound. For touch, drag the left stick to move and swipe elsewhere to look around. Escape or the question mark pauses and opens the guide, which also holds the language (Bahasa Melayu or English), look sensitivity and invert settings.

Every action has a controller button (the 18 of a DualSense in the browser's standard layout), a key and a touch control:

| Action | Keyboard | Controller (Xbox) | Touch |
| --- | --- | --- | --- |
| Jump, climb, leap, dive in | Space | ✕ (A) | ⤒ |
| Crouch, dive under water, let go, go back | C / Ctrl | ○ (B) | Crouch button |
| Talk, ride, take, trade (hold to reel in or force a door) | E | □ (X) | Action button |
| Eat | Z | △ (Y) | ✚ |
| Parry | K / Right-click | L1 (LB) | Shield |
| Strike | J / Click | R1 (RB) | Blade |
| Roll | L | L2 (LT) | Roll arrow |
| Run | Shift | R2 (RT) | Stick to the edge |
| Map | Tab / N | Create (View) | Map button |
| Pause and settings | Esc / ? | Options (Menu) | ? |
| Free camera | F | L3 (LS) | Compass |
| Third person view | O | R3 (RS) | Figure |
| Throw a stone, pepper or a torch | X | ↑ (↑) | Tool button |
| Lamp on or off at night | B | ↓ (↓) | ◐ |
| Change what you throw | Q | ← (←) | ⇄ |
| Whistle for your horse | H | → (→) | ♪ |
| Bag and saddlebags | I | PS (Guide) | Bag button |
| Play The Third Shot | V | Touchpad (Share) | Play button |

Also on the keyboard: walk W A S D; look with the arrows or drag, click to capture the mouse; while hanging A D shimmy, W pulls up, S lets go; in free camera Q and E fly down and up (L1 and R1 on a controller); market, pier and overlook views 1, 2, 3; time of day T; sound M; hide interface U; return to start R; frame rate P; quality G.

In the market, open the chart with **Tab**, **N**, the map button or Create on a controller. Select a landmark or a point on the map. Cycle landmarks with the arrows or D-pad. Close the chart to follow a bearing and distance. The marker clears within four metres. You can also clear it from the chart with Backspace, Delete, Square (X) or the button below the destination. The chart pauses play, including the countdown. Waypoints stay hidden during The Third Shot.

On a phone, tap **…** to reach the camera, time, sound and reset controls. In the pause panel, the sound captions switch is just above the controls table.

On a standard gamepad, use the sticks to move and look. On the ending card, Cross (A) plays again and Circle (B) returns to the market. The browser may reserve some buttons, including PS and the touchpad.

## Build from a checkout

Use Node.js 22 or 24 and npm. From the project directory run

```sh
npm ci
npm run build
```

Open `dist/market/index.html` for the market. The jetty loads files, so it needs a server. Use `npm start` with Python 3 available as `python3`. The static server serves the dist folder on port 3000. Source checkouts generate the HTML locally.

## Verify

After `npm ci`, use the smallest check that covers the change.

| Command | What it checks |
| --- | --- |
| `node --test tests/fast/actions.test.mjs` | Only the primary button rules and their Malay labels. |
| `npm run test:fast` | Jetty actions, stamina, bench transitions and touch controls in Node.js. No build, browser, server or WebGL. |
| `npm run test:touch` | Bundles only the bench fixture. Mobile Chromium taps Sit and Get up on the real jetty page layout without loading the 3D world. |
| `npm test` | Runs the fast checks first, rebuilds, then runs the existing Node tests, market smoke test and reference views. |

For a new jetty feature, put a `*.test.mjs` file in `tests/fast/`. Check which controls appear, what pressing them does and which controls return when the player leaves that state. See [the bench test](tests/fast/controls.test.mjs) for an example. The fixture uses the real player, bench and touch modules with a flat floor, a local pose file and a jsdom page. The generated input sequences use a fixed seed for repeatable failures.

Both browser commands need Python 3 as `python` with the Playwright package and either Chromium on PATH or Playwright's Chromium. To install the latter on a development machine use `python -m pip install playwright` and `python -m playwright install chromium`. For just the timing tests use `node --test tests/performance.test.mjs`. The last step, `tests/views.py`, compares the opening and pier views with `tests/golden/`. After a deliberate change to either, run `python tests/views.py --update` and commit the images.

## Continue development

Read [HANDOFF.md](HANDOFF.md) first. Both coding assistants use [AGENTS.md](AGENTS.md). The [project notes](PROJECT.md), [progress](PROGRESS.md) and [decision record](DECISIONS.md) explain the scope.

The code uses Three.js under the [MIT licence](THREE-LICENSE.txt). The game generates geometry, textures, sounds and effects locally.
