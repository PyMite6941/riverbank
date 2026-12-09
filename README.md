# Riverbank

Flashcards and studying, kept on your own machine. No account, no server, no subscription.

```bash
npm start     # http://127.0.0.1:4747 (this computer only)
npm test
```

Needs Node 20+. No dependencies.

## What works

- Decks: create, rename by editing, delete (two clicks)
- Cards: add, edit, delete. Paste many at once as `term :: definition` lines, or text copied from Quizlet,
  Anki ("Notes in Plain Text") or a spreadsheet (tab or CSV). A paste uses one format; lines that do not
  fit it are skipped and counted.
- **Practice**: go round until you know every card; missed cards come back a few cards later. Space
  shows the answer, 1/2 grade it.
- Backup: download everything as JSON, restore it later (decks with the same id are replaced, others kept)

Decks live in this browser's storage for `127.0.0.1:4747`. Clearing site data deletes them, so keep a backup.
If saved data ever cannot be read, Riverbank refuses to save over it until you restore a backup.

## What is Matt's to write

| File | What it does | Switches on |
|---|---|---|
| `public/core/scheduler.js` | Spaced repetition: `review()` and `dueQueue()` (SM-2 first, then FSRS) | The **Review N due** button with Again/Hard/Good/Easy. Detected automatically once both work. |
| `public/core/annotate.js` | Anchoring highlights in PDFs, and highlights → cards | Not wired yet: needs a reading view first |

Both moved here from Stride on 2026-12-08, unchanged apart from the product name.

## Layout

| Path | |
|---|---|
| `server.mjs` | Static server for `public/`, loopback only, strict CSP, path traversal refused |
| `public/app.js` | Screens. Card text is always set as text, never HTML |
| `public/lib/decks.js` | Data model, paste parsing, backups, practice queue (no browser APIs) |
| `public/lib/spaced.js` | Bridge to `core/scheduler.js` |
| `test/` | `node --test` |
