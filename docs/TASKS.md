# Working together on Keris

The owner sets priorities. Either agent can implement or review. A review is read-only unless assigned fixes.
Use this page for planned work and `HANDOFF.md` for context that must survive a session.

| ID | Candidate work | Owner | Status |
| --- | --- | --- | --- |
| ENG-01 | Keep the previous model manifest live if any upload fails, with a failure test | Unassigned | Proposed |
| ENG-02 | Share one verification command between local development and CI | Unassigned | Proposed |

Proposals are not assignments. Use a fresh ID for work assigned in chat. No board edit is needed for a
one-session task. Include any relevant board or handoff edits in the task commit.

## Before editing

1. Follow AGENTS.md. From the repository root run `node scripts/coordinate.mjs status`.
   Read relevant handoffs. A live claim takes precedence over this page.
2. Use one writer per checkout. By default take turns on main. Parallel edits require separate linked
   worktrees of this same clone and disjoint paths. Separate clones and other computers cannot see claims.
   For a linked task branch start clean from current main and use `git pull --ff-only origin main`.
3. Claim every intended file or directory, including shared files. Example for an assigned Claude task
   (replace the agent, ID and paths as needed):

   ```powershell
   node scripts/coordinate.mjs claim Claude ENG-01 scripts/upload-models.mjs
   ```

   A failed command grants nothing. Check status and wait or do read-only work. Before expanding scope,
   stop editing and reclaim the full set while the checkout is idle. Never edit another agent's files.

## Finish one task at a time

1. Run `node scripts/coordinate.mjs build Claude ENG-01` before any build, checks or upload.
   Wait if occupied. Keep the reservation through verification and push.
2. Integrate on main. For parallel work, commit locally on the task branch after checks, then have the
   main checkout owner integrate the exact commit on a clean main when idle. Transfer the reservation by
   releasing the task claim and claiming the integration paths and build on main. Recheck status first.
   Never push a task branch to production. If main changed, check the integrated result again.
3. Follow AGENTS.md for checks, push and report. Run `node scripts/coordinate.mjs release Claude ENG-01`
   from the claiming checkout when finished or stopping. This releases both paths and build.

Claims are advisory. They do not block editors or Git. The helper stores local records under the Git common
directory in `keris-claims`. After a crash, verify the session has stopped and inspect uncommitted work
before releasing its claim from the original checkout. Never clear a claim based on age alone.
If the helper stays busy, check for a stopped helper before removing an empty stale `busy` directory.
