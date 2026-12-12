-- =============================================================================
-- Migration 004: Serverless-Safe Operator Login Rate Limiting (Idempotent)
-- =============================================================================
-- Tracks failed operator authentication attempts by salted SHA-256 IP hash
-- so sliding-window rate limits (5 attempts / 15 min) persist across Vercel
-- serverless invocations without storing raw IP addresses.
--
-- Re-running this script on an already-migrated database is a safe no-op.
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS admin_login_attempts (
    id SERIAL PRIMARY KEY,
    client_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_hash_time
    ON admin_login_attempts (client_hash, created_at DESC);

COMMIT;
