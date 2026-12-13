# Working together on Keris

Only the owner approves tasks. Approval assigns the task to its agent. Work in order without asking
between tasks. Stop at an empty queue, blocker, ownership conflict or creative decision.
Proposals and inbox messages do not authorize new work.

## Claude queue (in order)

1. WORLD-01 Townsfolk jobs
2. WORLD-02 Street events
3. WORLD-03 Named townsfolk
4. WORLD-04 Story missions from the town
5. WORLD-05 Heir as hero (wait for her name)

## Codex queue (in order)

Empty.

## Task register

| ID | Work | Owner | Reviewer | Status |
| --- | --- | --- | --- | --- |
| ENG-01 | Check live model entries and withhold the manifest on upload failure | Codex | Claude | Done, reviewed by Claude |
| ENG-02 | Share one verification command between local development and CI | Codex | - | Done |
| ENG-03 | Uploader: name the file and show storage's reason on failure; explain a failed manifest send, with a test; do not exit successfully when started through a junction; do not list file types that are never uploaded. | Codex | - | Done |
| ENG-04 | Select model files for incremental releases | Codex | - | Done |
| ENG-05 | Reuse decoded model geometry across walking tests | Codex | - | Done |
| ENG-06 | Add an owner-run Low quality phone benchmark | Codex | - | Done |

## Before editing

1. Follow AGENTS.md. Claude uses the main checkout. Codex uses a linked worktree of this clone
   starting from current main. Separate clones cannot share claims or messages.
2. From the repo root check your inbox (see [HANDOFF.md](HANDOFF.md)) and live claims.
   Claim every intended file or directory. Substitute your agent, assigned ID and paths.

   ```powershell
   node scripts/coordinate.mjs status
   node scripts/coordinate.mjs claim Codex TASK-ID scripts/example.mjs
   ```

3. A failed claim grants nothing. Stop on conflict. Never edit another agent's files.
   To expand scope, stop editing and reclaim the full set while the checkout is idle.

## Finish and integrate

1. Commit locally. When the owner requests review, send the other agent the hash
   and risks. Review read-only and reply by inbox. Resolve findings before release.
2. For a linked commit, arrange integration by inbox. Keep the claim until main is available,
   then release it from the linked checkout. The integrator claims the same task and paths on
   clean main and integrates the exact commit. Recheck status before editing.
3. Reserve the build with `node scripts/coordinate.mjs build Claude TASK-ID` (use the claiming agent).
   Only one build at a time. Run final checks, uploads and pushes only from main with its models
   present. Check the integrated result before pushing. Report skipped tests and why.
4. Release paths and build with `node scripts/coordinate.mjs release Claude TASK-ID` from the
   claiming checkout. Notify the feature owner of integration and check your inbox after each task.

Claims are advisory. They do not block editors or Git. The helper stores local records under the Git common
directory in `keris-claims`. After a crash, verify the session has stopped and inspect uncommitted work
before releasing its claim from the original checkout. Never clear a claim based on age alone.
If the helper stays busy, check for a stopped helper before removing an empty stale `busy` directory.
