---
trigger: glob
globs: "src/server/db/**"
description: "Neon PostgreSQL schema, idempotent migration, and seed rules for MyShaqyru.kz."
---

# Database & Migration Rules (`src/server/db/`)

- Target **Neon PostgreSQL 14+** using `pg` and `process.env.DATABASE_URL` (loaded from `.env.local` locally and Vercel env vars in production).
- Wrap every schema, migration, and seed SQL file in `BEGIN; ... COMMIT;`.
- Write **idempotent, zero-data-loss** migrations (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, guarded `DO $$` blocks) that preserve existing tenant rows (e.g., `atyrau-toy-2026`).
- Use UUID primary keys on `users` and `invitations`, and `REFERENCES invitations(id) ON DELETE CASCADE` on tenant child tables (`agenda`, `wishes`).
- Keep `src/server/db/schema.sql` synchronized with numbered migrations in `src/server/db/migrations/` and register new migrations in `src/server/db/migrate.js`.
- Keep `seed-demo.sql` strictly scoped to `demo` and `demo-*` UIDs — never touch real client invitations.
- **Never** commit real database connection strings, passwords, tokens, or production PII into SQL files, scripts, or docs.
