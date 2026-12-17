# Decisions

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
