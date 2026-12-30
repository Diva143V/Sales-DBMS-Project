# Resort Sales DBMS (Phase 1)

Local SQLite (`node:sqlite`) and browser dashboard replacing `Sales Database 2026.xlsx`.

## Requirements

- Node.js **22.13.0 or later** (verified on `v24.13.0`)
- No external database server or frontend build step

## Quick start

```powershell
npm install
npm run seed
npm start
```

Open `http://localhost:3000` in Chrome, Edge, or Firefox. The server binds strictly to `127.0.0.1`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start the local server on `http://127.0.0.1:3000` |
| `npm run seed` | Load ~60 synthetic sample contacts across all 5 tabs as a rollbackable batch |
| `npm test` | Run unit, database, import/export round-trip, API, and 50k performance tests |
| `npm run backup` | Create a consistent `VACUUM INTO` snapshot in `backups/` |
| `npm run restore` | Restore `data/sales.db` from the latest snapshot (or pass a filename) |

## Architecture

- `src/db/`: Single module seam wrapping `node:sqlite`, migrations (`migrations/001_initial.sql`), triggers, and transactions.
- `src/cleaning/`: Pure normalization and classification rules (company names, phone splitting, city normalization, `Column2`–`Column4` classification).
- `src/importer/`: Multi-tab `.xlsx` and `.csv` preview, commit, batch rollback, workbook export, and directory CSV export.
- `src/server/`: Express JSON API (`/api/*`) + static file server (`public/`) with localhost-only Host check and no CORS headers.
- `public/`: Plain ES-module search-first dashboard, directory table, and company drawer.
