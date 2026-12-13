# Project decisions

## 2026-12-13 — Coordinate locally and keep one release at a time

Every main push deploys. Live claims therefore stay in the shared Git directory so linked worktrees
can see them immediately without a deployment. The board holds longer-lived plans. Use the same
AGENTS.md rules for Claude and Codex and choose the implementer per task.

Revisit the local helper if agents start using separate clones or computers.
