# Project decisions

## 2026-12-13 — Coordinate locally and keep one release at a time

Every main push deploys. Live claims therefore stay in the shared Git directory so linked worktrees
can see them immediately without a deployment. The same directory holds one file per pending inbox note.
The owner approves ordered queues in docs/TASKS.md. AGENTS.md assigns feature ownership.
Claude uses main with the models. Codex uses a linked worktree. Final checks, uploads and pushes
run serially on main.

Revisit the local helper if agents start using separate clones or computers.
