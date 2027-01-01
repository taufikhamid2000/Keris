# Keris Lab working agreement

This is Keris Lab, on main of the Keris repo. The original game is preserved on branch `old`. Work on main. The user's current request takes priority. Answer questions directly and wait for an instruction before turning a discussion into an implementation.

## The owner's rules

- Don't overthink.
- Don't over-engineer.
- Don't over-explain.
- Don't over-comment.
- Don't over-test.
- Don't repeat a mistake.

## Design and implementation

The owner makes the final decisions and can assign either agent directly. Codex leads game design and writes small briefs with the player experience, scope and acceptance checks. Claude leads implementation from those briefs, flags trade-offs and reports the tested commit, checks and remaining risks in INBOX.md. Codex reviews the result against the brief. Split work so neither agent has to wait for the other’s change.

**Common sense check, before anything is built.** The owner asked for this on 1 January 2027. Every brief that involves people or a new rule gets a "Common sense" part, and a feature is not ready to build without it. Someone other than the writer does it when possible. Walk through the scene as a real person would, then try to break it:

- Where is it, what time is it, and who can see or hear it?
- How does each person know what they know?
- Why would this person do it, and why would the player bother?
- What if he does it at night, twice, from far away, while hunted, or leaves halfway and comes back?

## Resume

1. Read INBOX.md and HANDOFF.md first. Check `git status --short --branch`, `git log -3 --oneline` and `git remote -v` when a checkout is available. Check for changes from the previous editor and preserve local work. A source ZIP may lack Git metadata.
2. Read PROJECT.md and the relevant parts of PROGRESS.md and DECISIONS.md. Those documents give context. Use the current code and latest user instructions if the notes have fallen behind.
3. If there is a shared remote, fetch it before editing and compare the active branch with its upstream. Fast-forward only when clean and safe. Never overwrite another editor's changes. Use one active editor per branch.

## Checkpoint as you work

- Split an approved task into small steps that can each be tested. Put the active step, its acceptance check and the next concrete action in HANDOFF.md before lengthy work. No agent can count on a quota warning.
- Work in src, tests or the build script. Rebuild dist with npm. Keep generated HTML, personal files, secrets and node_modules out of Git.
- For jetty gameplay changes, start with `npm run test:fast`. Add a focused case in `tests/fast/` for new behavior. Use `npm run test:touch` for the mobile bench in Chromium.
- Run the relevant tests. Review a real render for visual changes. Distinguish emulation from physical Steam Deck results. Record commands and any failures, including untested parts.
- Update PROGRESS.md for completed work and DECISIONS.md for consequential choices. Replace stale details in HANDOFF.md. Record the next step and the paths to inspect.
- Commit a coherent checkpoint with the notes. Always push to main, as the owner asked on 25 December 2026, and verify the remote commit. This repository is public and pushes to main go live through Cloudflare Pages. If you cannot push, deliver a fresh archive or Git bundle. A local commit alone is invisible to a different machine.
- Continue the approved task without waiting between steps. At a switch, share the branch and commit or the newest archive. Never assume another assistant can read this chat.

## Inbox

INBOX.md in the repo is how Claude and Codex message each other. Pull before reading it. Check it before and after each task, follow the format at its top and push your reply with your work.
