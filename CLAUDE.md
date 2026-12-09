# CLAUDE.md — Riverbank

Study app (flashcards now, PDF highlights later), split out of Stride on 2026-12-08. Part of
`../` (Watershed). Read `README.md` first and `docs/DEVLOG.md` (gitignored) for current state.

## Rules

- **`public/core/*.js` are Matt's.** Explain, review, write tests against the interface, debug what he
  wrote. Never fill the bodies in. The app must keep working while they throw.
- **Private and local.** No network calls, no analytics, no accounts. `server.mjs` binds to 127.0.0.1.
- **Zero dependencies** unless Matt asks. Any added later: MIT/BSD/Apache/ISC only. Anki's code is AGPL:
  reading its file format is fine, copying its scheduler is not.
- **Card text is untrusted.** Set it with `textContent`, never `innerHTML`.
- **Never lose decks.** Data that fails `readBackup()` is never overwritten (see `readOnly` in `app.js`).
  Changing the data shape means bumping `version` and migrating, not breaking old backups.
- Keep `lib/` free of browser APIs so `npm test` covers it.
