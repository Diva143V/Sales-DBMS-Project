# ADR-001: Stack Decision and Phase 2 Outlook

- **Status**: Accepted (Phase 1)
- **Date**: 2026-12-16
- **Deciders**: Project owner

## Context

Phase 1 replaces `Sales Database 2026.xlsx` on a single Windows machine, must hold 1,000+ contacts (scaling to ~50,000 contacts without redesign), require zero database-server administration, and keep a clean path to Phase 2 hosted deployment and user logins.

## Decision

1. **Runtime & Database**: Node.js (`>=22.13.0`, verified on `v24.13.0`) using built-in `node:sqlite` (`DatabaseSync`) in WAL mode with `PRAGMA foreign_keys = ON`.
2. **Database Seam**: All SQL and `node:sqlite` calls live behind a single `src/db/` module so swapping drivers or migrating to PostgreSQL in Phase 2 touches only that module.
3. **Server**: Express listening strictly on `127.0.0.1`, rejecting non-`localhost` `Host` headers and sending no CORS headers.
4. **Import/Export**: `exceljs` for multi-tab `.xlsx` reading/writing and built-in CSV handling with formula-injection protection.
5. **Frontend**: Plain ES modules + HTML/CSS with no build step, served from `public/`, so `npm start` runs everything with zero build tooling.

## Consequences

- Zero native C++ build tools needed on Windows.
- Single-file SQLite database enables `VACUUM INTO` snapshots before every import, rollback, and daily startup.
- Multi-user concurrent writes across different machines wait for Phase 2 (PostgreSQL + `users` table).
