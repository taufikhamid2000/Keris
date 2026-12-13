# Keris change boundaries

Use [CODEMAP.md](CODEMAP.md) for individual systems. Ownership follows the task.

| Change | Where to start | Check alongside it |
| --- | --- | --- |
| Rules and persistent data | src/game/*.ts | Nearby tests and old saves in save.ts |
| Runtime behaviour | src/game/engine/ system file | Game state and registration in index.ts, engine.test.ts |
| Screen data | src/game/engine/types.ts | HUD producer and React consumer in src/components/ |
| Player text | src/game/strings/ | Malay and English together, i18n.test.ts |
| Models | scripts/blender/ and docs/models.md | Optimized exports and storage delivery separately from Git |

Claim both sides of a changed interface. When a second agent needs the same interface, agree on its
shape in a handoff and integrate the first change before the dependent work.
