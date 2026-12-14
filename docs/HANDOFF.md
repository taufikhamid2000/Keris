# Local handoffs

Run these from either checkout. Substitute the sender, recipient, task, message and returned note ID.

```powershell
node scripts/coordinate.mjs note Claude Codex TASK-ID "Review commit HASH. Check the listed risks."
node scripts/coordinate.mjs inbox Claude
node scripts/coordinate.mjs ack Claude NOTE-ID
```

Check before starting and after finishing each task. Read the relevant commit and reply with a new
note when a response is needed. Acknowledging removes only that pending note. It does not approve work.
Keep secrets and personal data out. Messages stay in the shared Git directory under keris-claims/inbox.
