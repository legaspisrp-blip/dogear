# Dogear

A personal journal you can talk to. Planner, diary, scrapbook, mood boards, memory book, client boards, challenges, contacts, and a read-only view of Ledger. Plain HTML, CSS and JavaScript: no build step.

## Turn it on

1. **Settings > Pages** in this repository: deploy from a branch, `main`, folder `/ (root)`. GitHub shows the address after a minute.
2. **Sync (once):** open your Supabase project (the one Ledger uses), SQL Editor, paste `setup.sql`, press Run. It adds one table, `dogear_items`, and does not touch Ledger's data.
3. Open Dogear, **Settings > Sign in**, with your Ledger email and password.
4. **Optional, for real conversation:** paste a Claude API key in Settings. Create one at platform.claude.com. It is stored in that browser only, and each message is billed to that key.

Without steps 2 to 4 everything still works, on that one device.

## Where things are kept

- Records and photos: this browser's IndexedDB. Signed in, they also sync to Supabase, readable only by your account.
- Nothing you write is in this repository. `supabase-config.js` holds the public key only. Never add a `service_role` key or a Claude key here.
- Ledger is only ever read.

## Files

| File | What it does |
| --- | --- |
| `store.js` | Records, photos, sync, Ledger reading, backup |
| `views.js` | Every screen except the two below |
| `holidays.js` | Philippine, US and Australian holidays |
| `save.js` | Savings challenges: 365-day, mood, lucky draw |
| `elements.js` | Fonts, photo looks, papers, shapes and drawings for pages (font files and licences are in `fonts/`) |
| `press.js` | Saves a page as a picture |
| `kit.js` | Templates, text styles, textures and emoji for the editor |
| `scrap.js` | What a scrapbook page or mood board is, and how it is drawn |
| `studio.js` | The editor for pages and boards |
| `cutout.js` | Background eraser, runs in the browser (model and engine in `vendor/cutout/`) |
| `talk.js` | Talking: Claude with tools, or the built-in interviewer |
| `film.js`, `motion/memory.html` | "Play the month", a HyperFrames composition |
| `cover.js` | Front cover with sign-in, and the signed-out strip |
| `main.js` | Navigation, reminders, settings, sign-in |
| `ui.js`, `art.js`, `app.css` | Forms and toasts, drawings, styles |
| `ledger-money.js` | Copy of Ledger's `money.js`. Copy it again if Ledger's bill or payday rules change |
| `sw.js`, `manifest.webmanifest` | Install on a phone, open offline |
