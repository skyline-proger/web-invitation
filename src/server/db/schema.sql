-- =============================================================================
-- MyShaqyru.kz (Sakeenah) Canonical SaaS PostgreSQL Schema (Neon / Postgres 14+)
-- =============================================================================
-- Use this file for fresh database setup.
-- For migrating an existing v1/v2 database (e.g., atyrau-toy-2026), run:
--   bun run db:migrate
--   (executes src/server/db/migrations/002-saas-schema-refactor.sql)
-- =============================================================================

BEGIN;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Users (multi-tenant owners; future dashboard / auth readiness)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT,
    phone TEXT,
    name TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower
    ON users (LOWER(BTRIM(email)))
    WHERE email IS NOT NULL AND BTRIM(email) <> '';

CREATE INDEX IF NOT EXISTS idx_users_phone
    ON users (phone)
    WHERE phone IS NOT NULL;

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. Invitations (multi-tenant event pages)
CREATE TABLE IF NOT EXISTS invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uid VARCHAR(100) NOT NULL UNIQUE,
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    event_type VARCHAR(50) NOT NULL DEFAULT 'wedding'
        CHECK (event_type IN ('wedding', 'sundet_toy', 'kyz_uzatu', 'jubilee', 'betashar', 'tusau_keser', 'other')),
    template_id VARCHAR(100) NOT NULL DEFAULT 'classic-floral',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    stats_token TEXT NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', ''),
    event_date DATE NOT NULL,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_invitations_owner_id
    ON invitations (owner_id)
    WHERE owner_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_invitations_active_uid
    ON invitations (uid)
    WHERE is_active = TRUE;

DROP TRIGGER IF EXISTS update_invitations_updated_at ON invitations;
CREATE TRIGGER update_invitations_updated_at
    BEFORE UPDATE ON invitations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 3. Agenda (normalized event schedule with localized JSONB title/description)
CREATE TABLE IF NOT EXISTS agenda (
    id SERIAL PRIMARY KEY,
    invitation_id UUID NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    event_date DATE,
    time_label VARCHAR(50) NOT NULL DEFAULT '',
    start_time VARCHAR(10),
    end_time VARCHAR(10),
    title JSONB NOT NULL DEFAULT '{"kz": "", "ru": ""}'::jsonb,
    description JSONB NOT NULL DEFAULT '{"kz": "", "ru": ""}'::jsonb,
    location TEXT,
    address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_agenda_invitation_sort
    ON agenda (invitation_id, sort_order, id);

-- 4. Wishes / Family-aware RSVP
CREATE TABLE IF NOT EXISTS wishes (
    id SERIAL PRIMARY KEY,
    invitation_id UUID NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
    guest_name VARCHAR(100) NOT NULL,
    attendance_status VARCHAR(20) NOT NULL DEFAULT 'MAYBE'
        CHECK (attendance_status IN ('ATTENDING', 'NOT_ATTENDING', 'MAYBE')),
    adults_count INTEGER NOT NULL DEFAULT 1
        CHECK (adults_count >= 0 AND adults_count <= 20),
    children_count INTEGER NOT NULL DEFAULT 0
        CHECK (children_count >= 0 AND children_count <= 20),
    message TEXT NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    idempotency_key VARCHAR(64),
    submitter_hash VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_wishes_invitation_guest
    ON wishes (invitation_id, LOWER(BTRIM(guest_name)));

CREATE UNIQUE INDEX IF NOT EXISTS uq_wishes_invitation_idempotency
    ON wishes (invitation_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_wishes_public_feed
    ON wishes (invitation_id, created_at DESC)
    WHERE is_public = TRUE;

CREATE INDEX IF NOT EXISTS idx_wishes_rate_limit
    ON wishes (invitation_id, submitter_hash, created_at DESC)
    WHERE submitter_hash IS NOT NULL;

-- 5. Schema migrations registry
CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(255) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. Serverless-safe operator login rate limiting (non-PII salted IP hashes)
CREATE TABLE IF NOT EXISTS admin_login_attempts (
    id SERIAL PRIMARY KEY,
    client_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_hash_time
    ON admin_login_attempts (client_hash, created_at DESC);

COMMIT;
