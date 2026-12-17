# Decisions

## Preserve a small playable reference

The market-baseline branch at `b5b8989` preserves the first standalone build. Keep a way to return to the peaceful market while testing gameplay. The original game is preserved on the old branch of the same repository.

## Browser prototype

Three.js and esbuild make a single HTML file that can be opened on the Windows handheld. All art and audio are procedural. This choice keeps iteration cheap. A future commercial engine choice is still open.

## Rendering

The water uses a mirrored camera. While the view is stationary the renderer can reuse its previous reflection for up to about 67 ms. Water animation still runs every frame. Camera movement, viewport changes and lighting changes invalidate the cached view.

Automatic scaling starts at full quality. Two consecutive slow measurement windows with a mean over 35 ms lower quality one step. Eight windows under 19 ms allow a step back up. The timer resets after changes. Manual High, Balanced and Low use 100%, 85% and 70% of the capped base resolution. The lower two turn off multisampling. These are tuning choices to test on real hardware.

## Continuity

A small commit, its tests and one shared handoff make the next editor independent of chat history. The owner chose the public Keris repository for this handoff. Codex leads design and Claude implements the briefs. The owner has final say. A Git bundle keeps history available across machines when a remote is unavailable.
