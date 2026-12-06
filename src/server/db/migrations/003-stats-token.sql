-- =============================================================================
-- Migration 003: Per-Invitation Host Stats Magic-Link Token (Idempotent)
-- =============================================================================
-- Adds `stats_token` to `invitations` with a unique UUID-derived hex default,
-- backfills any existing rows safely, and enforces NOT NULL.
--
-- Re-running this script on an already-migrated database is a safe no-op.
-- =============================================================================

BEGIN;

ALTER TABLE invitations
    ADD COLUMN IF NOT EXISTS stats_token TEXT;

ALTER TABLE invitations
    ALTER COLUMN stats_token SET DEFAULT replace(gen_random_uuid()::text, '-', '');

UPDATE invitations
SET stats_token = replace(gen_random_uuid()::text, '-', '')
WHERE stats_token IS NULL OR BTRIM(stats_token) = '';

ALTER TABLE invitations
    ALTER COLUMN stats_token SET NOT NULL;

COMMIT;
