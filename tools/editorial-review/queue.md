# Local editorial queue

Run Node 24 from the repository root. Keep the SQLite file in a private directory outside the checkout. Each desk has its own file. Operator IDs are self-reported and do not authenticate users. Use this only on a trusted workstation with approved data. Do not enter source identities or sensitive notes.

```sh
desk() { node tools/editorial-review/queue.mjs "$HOME/this-desk.sqlite" "$@"; }
desk submit item-01 editor-A < record.json
desk list
desk review item-01 editor-B
desk approve item-01 editor-B
desk export
desk withdraw item-01 editor-B
desk log
```

Input is one object using the same fields as the existing validator. Export checks eligibility again and separates stale IDs. Withdrawal clears the active payload and retains an operator log. It cannot erase backups or recall earlier exports. Use a fresh ID when correcting a submission. No command posts to a public service.
