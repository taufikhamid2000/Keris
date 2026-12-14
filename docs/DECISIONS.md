# Project decisions

## 2026-12-13 — Coordinate locally and keep one release at a time

Every main push deploys. Live claims therefore stay in the shared Git directory so linked worktrees
can see them immediately without a deployment. The same directory holds one file per pending inbox note.
One agent leads scheduling and owns main with its local models: Codex at first, Claude since 2026-12-14 (owner).
The lead integrates and runs final checks, uploads and pushes serially on main. The other works in a linked worktree.

Revisit the local helper if agents start using separate clones or computers.
