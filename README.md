# Keris Lab

Keris connects a home in Kampung Baru, Kuala Lumpur, in 2026 to the port of Melaka in 1511. Both versions of the port run in a WebGL 2 browser.

## Main game

[Play Keris](https://keris.taufikhamid.com/). Explore Tok’s study and house in first person, then draw the keris to enter 1511. From the jetty you can reach the kampung, palace, rice fields and Bukit Cina, ride a horse, or sail the Helang Laut to trade and fight at sea.

- **Keyboard and mouse.** WASD to walk or steer, mouse to look, Shift to run or gallop, Space to jump or dodge, and E to use the current action. Z draws or sheathes the keris, J strikes or fires, and L blocks. Tab opens the map, T whistles for the horse and O opens today's list. To go back to 2026, take the keris in the kampung house. At the helm, W and S row or reverse, A and D steer and F raises or lowers the sails.
- **Touch and controller.** Drag on the left or use the left stick to move, then drag on the right or use the right stick to look. Use the action buttons shown on screen. The pause menu has the full controls for your input device and a Bahasa Melayu option.
- **Ghost runs.** By day, ask Pak Alang in the kampung for the Sultan’s horse and ride to the palace road junction leading toward Bunga Raya, then choose **Start the round**. Or cast off from Upeh, head out to sea and choose **Start race**. R does the same. Follow the arrow and pass the marked circles in order. On later runs the blue ghost replays your best, with a positive gap when you are behind. Each course has its own saved best.
- **Accessibility.** Settings has text size, sound captions, separate background sound, camera shake, vibration, look speed, and a tap instead of a hold for running, blocking, diving and long work. Keys can be changed. Camera shake starts off if your system asks for less motion.
- **Saving.** Progress is stored in this browser. The 1511 game saves when you are safely exploring, sitting, riding, rowing or at the helm. Fights and other temporary states wait for a safe moment. Continue restores the last save. **Start over** clears progress and keeps your settings.
- **Graphics.** Open Settings or the map’s Graphics panel to choose a profile for Phone, Steam Deck or PC. A profile change takes effect the next time the game opens. The default is selected from your device.

The main game starts in `jetty/src/main.js`, the world parts are registered in `jetty/src/parts.js`, and the 2026 house is in `jetty/src/now.js`. Asset sources and licences are in [jetty/ASSETS.md](jetty/ASSETS.md).

## Market game

[Play the market](https://keris.taufikhamid.com/market/) or open the built market HTML locally. This version starts the market at golden hour with day, night and weather. The standalone market file works offline and has its own save.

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
| `npm run test:fast` | Jetty gameplay and controls in Node.js. No build, browser, server or WebGL. |
| `npm run test:touch` | Bundles only the bench fixture. Mobile Chromium taps Sit and Get up on the real jetty page layout without loading the 3D world. |
| `npm run play:bot` | Random play in Chromium, three runs with keyboard, touch and controller, in both languages. Reports errors, freezes, falls, places he gets stuck and overlapping or cut-off text. `-- --seed=20 --size=6` plays other seeds. `-- --only=3 --trace` repeats one. |
| `npm run play:sheet` | Draws ten places by day and night and Tok's house on one picture, `qa/sheet.jpg`. Run it before anything goes live, and look at it. |
| `npm test` | Runs the fast checks first, rebuilds, then discovers every top-level Node test, runs the jetty touch and market smoke checks, and compares the market reference views. |

For a new jetty feature, put a `*.test.mjs` file in `tests/fast/`. Check which controls appear, what pressing them does and which controls return when the player leaves that state. See [the bench test](tests/fast/controls.test.mjs) for an example. The fixture uses the real player, bench and touch modules with a flat floor, a local pose file and a jsdom page. The generated input sequences use a fixed seed for repeatable failures.

The browser checks need Python 3 as `python` with the Playwright package and either Chromium on PATH or Playwright's Chromium. To install the latter on a development machine use `python -m pip install playwright` and `python -m playwright install chromium`. For just the timing tests use `node --test tests/performance.test.mjs`. The last step, `tests/views.py`, compares the opening and pier views with `tests/golden/`. After a deliberate change to either, run `python tests/views.py --update` and commit the images.

The two `play` commands need `npm run build` first and Playwright for Node. The sheet takes about two and a half minutes in software Chromium and the bot about four. Each game page needs about 3 GB of memory. They are not part of `npm test`.

## Continue development

Read [HANDOFF.md](HANDOFF.md) first. Both coding assistants use [AGENTS.md](AGENTS.md). The [project notes](PROJECT.md), [progress](PROGRESS.md) and [decision record](DECISIONS.md) explain the scope.

The code uses Three.js under the [MIT licence](THREE-LICENSE.txt). The game generates geometry, textures, sounds and effects locally.
