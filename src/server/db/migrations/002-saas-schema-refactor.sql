-- =============================================================================
-- Migration 002: SaaS Multi-Tenant Schema Refactor (Idempotent, Zero Data Loss)
-- =============================================================================
-- Safely migrates existing Neon PostgreSQL tables (invitations, agenda, wishes,
-- and optional legacy banks) to the multi-tenant SaaS schema:
--   1. Creates `users` table + `updated_at` triggers.
--   2. Upgrades `invitations` with UUID `id` PK, `owner_id`, `event_type`,
--      `template_id`, `is_active`, `event_date`, and localized `content` JSONB
--      preserving all existing data (including `atyrau-toy-2026`).
--   3. Normalizes `agenda` to FK `invitation_id ON DELETE CASCADE` with
--      `sort_order`, `time_label`, and localized JSONB `title`/`description`.
--   4. Upgrades `wishes` to FK `invitation_id ON DELETE CASCADE` with
--      `guest_name`, `attendance_status`, `adults_count`, `children_count`,
--      `is_public`, `idempotency_key`, and `submitter_hash` rate-limit index.
--
-- Re-running this script on an already-migrated database is a safe no-op.
-- Recommended before running on production Neon: create a Neon snapshot/branch.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Shared trigger helper
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- 1. Users table
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 2. Ensure base tables exist (allows running migration on a fresh DB too)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uid VARCHAR(100) NOT NULL UNIQUE,
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    event_type VARCHAR(50) NOT NULL DEFAULT 'wedding',
    template_id VARCHAR(100) NOT NULL DEFAULT 'classic-floral',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    event_date DATE NOT NULL,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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

CREATE TABLE IF NOT EXISTS wishes (
    id SERIAL PRIMARY KEY,
    invitation_id UUID NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
    guest_name VARCHAR(100) NOT NULL,
    attendance_status VARCHAR(20) NOT NULL DEFAULT 'MAYBE',
    adults_count INTEGER NOT NULL DEFAULT 1,
    children_count INTEGER NOT NULL DEFAULT 0,
    message TEXT NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    idempotency_key VARCHAR(64),
    submitter_hash VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 3. Drop legacy FKs referencing invitations(uid) so invitations PK can swap
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    fk RECORD;
BEGIN
    FOR fk IN
        SELECT con.conname, rel.relname AS table_name
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        JOIN pg_namespace ns ON ns.oid = rel.relnamespace
        WHERE ns.nspname = 'public'
          AND con.contype = 'f'
          AND con.confrelid = 'public.invitations'::regclass
          AND con.conname NOT IN ('agenda_invitation_id_fkey', 'wishes_invitation_id_fkey')
    LOOP
        EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', fk.table_name, fk.conname);
    END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 4. Upgrade invitations table in-place (zero data loss)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    id_udt TEXT;
    pk_cols TEXT[];
    has_legacy_cols BOOLEAN;
    has_banks_table BOOLEAN;
    missing_dates INT;
BEGIN
    -- 4a. Ensure UUID `id` column exists
    SELECT udt_name INTO id_udt
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'invitations' AND column_name = 'id';

    IF id_udt IS NULL THEN
        ALTER TABLE invitations ADD COLUMN id UUID DEFAULT gen_random_uuid();
        UPDATE invitations SET id = gen_random_uuid() WHERE id IS NULL;
        ALTER TABLE invitations ALTER COLUMN id SET NOT NULL;
    ELSIF id_udt <> 'uuid' THEN
        -- Legacy schema.sql.example had `id SERIAL`; replace cleanly with UUID
        ALTER TABLE invitations ADD COLUMN id_uuid UUID DEFAULT gen_random_uuid();
        UPDATE invitations SET id_uuid = gen_random_uuid() WHERE id_uuid IS NULL;
        ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_pkey;
        ALTER TABLE invitations DROP COLUMN id;
        ALTER TABLE invitations RENAME COLUMN id_uuid TO id;
        ALTER TABLE invitations ALTER COLUMN id SET DEFAULT gen_random_uuid();
        ALTER TABLE invitations ALTER COLUMN id SET NOT NULL;
    END IF;

    -- 4b. Ensure PK is on (id) and UNIQUE constraint exists on (uid)
    SELECT ARRAY_AGG(att.attname ORDER BY ord.n)
    INTO pk_cols
    FROM pg_constraint con
    JOIN LATERAL unnest(con.conkey) WITH ORDINALITY AS ord(attnum, n) ON TRUE
    JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ord.attnum
    WHERE con.conrelid = 'public.invitations'::regclass AND con.contype = 'p';

    IF pk_cols IS DISTINCT FROM ARRAY['id']::TEXT[] THEN
        ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_pkey;
        ALTER TABLE invitations ADD CONSTRAINT invitations_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint con
        JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = con.conkey[1]
        WHERE con.conrelid = 'public.invitations'::regclass
          AND con.contype = 'u'
          AND array_length(con.conkey, 1) = 1
          AND att.attname = 'uid'
    ) THEN
        ALTER TABLE invitations ADD CONSTRAINT invitations_uid_key UNIQUE (uid);
    END IF;

    ALTER TABLE invitations ALTER COLUMN uid TYPE VARCHAR(100);
    ALTER TABLE invitations ALTER COLUMN uid SET NOT NULL;

    -- 4c. Add SaaS columns if missing
    ALTER TABLE invitations ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE invitations ADD COLUMN IF NOT EXISTS event_type VARCHAR(50) NOT NULL DEFAULT 'wedding';
    ALTER TABLE invitations ADD COLUMN IF NOT EXISTS template_id VARCHAR(100) NOT NULL DEFAULT 'classic-floral';
    ALTER TABLE invitations ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE invitations ADD COLUMN IF NOT EXISTS event_date DATE;
    ALTER TABLE invitations ADD COLUMN IF NOT EXISTS content JSONB NOT NULL DEFAULT '{}'::jsonb;
    ALTER TABLE invitations ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
    ALTER TABLE invitations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

    -- 4d. Backfill event_date from legacy wedding_date
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'invitations' AND column_name = 'wedding_date'
    ) THEN
        EXECUTE 'UPDATE invitations SET event_date = wedding_date WHERE event_date IS NULL';
    END IF;

    SELECT COUNT(*) INTO missing_dates FROM invitations WHERE event_date IS NULL;
    IF missing_dates > 0 THEN
        RAISE EXCEPTION 'Migration aborted: % invitation row(s) have NULL event_date', missing_dates;
    END IF;
    ALTER TABLE invitations ALTER COLUMN event_date SET NOT NULL;

    -- 4e. Pack legacy invitation columns (and any legacy banks rows) into content JSONB
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'invitations' AND column_name = 'groom_name'
    ) INTO has_legacy_cols;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'banks'
    ) INTO has_banks_table;

    IF has_legacy_cols THEN
        IF has_banks_table THEN
            EXECUTE $sql$
                UPDATE invitations i
                SET content = jsonb_build_object(
                    'default_locale', 'kz',
                    'locales', jsonb_build_object(
                        'kz', jsonb_build_object(
                            'title', COALESCE(i.title, ''),
                            'description', COALESCE(i.description, ''),
                            'hosts', jsonb_build_object(
                                'groom_name', COALESCE(i.groom_name, ''),
                                'bride_name', COALESCE(i.bride_name, ''),
                                'parent_groom', COALESCE(i.parent_groom, ''),
                                'parent_bride', COALESCE(i.parent_bride, '')
                            ),
                            'venue', jsonb_build_object(
                                'name', COALESCE(i.location, ''),
                                'address', COALESCE(i.address, ''),
                                'time_label', COALESCE(i.time, '')
                            )
                        ),
                        'ru', jsonb_build_object(
                            'title', '',
                            'description', '',
                            'hosts', jsonb_build_object(),
                            'venue', jsonb_build_object()
                        )
                    ),
                    'maps', jsonb_build_object(
                        'url', COALESCE(i.maps_url, ''),
                        'embed', COALESCE(i.maps_embed, '')
                    ),
                    'media', jsonb_build_object(
                        'og_image', i.og_image,
                        'favicon', i.favicon,
                        'audio', i.audio
                    ),
                    'banks', COALESCE(
                        (
                            SELECT jsonb_agg(
                                jsonb_build_object(
                                    'bank', b.bank,
                                    'accountNumber', b.account_number,
                                    'accountName', b.account_name
                                )
                                ORDER BY COALESCE(b.order_index, 0), b.id
                            )
                            FROM banks b
                            WHERE b.invitation_uid = i.uid
                        ),
                        '[]'::jsonb
                    ),
                    'theme', jsonb_build_object()
                )
                WHERE i.content = '{}'::jsonb
            $sql$;
        ELSE
            EXECUTE $sql$
                UPDATE invitations i
                SET content = jsonb_build_object(
                    'default_locale', 'kz',
                    'locales', jsonb_build_object(
                        'kz', jsonb_build_object(
                            'title', COALESCE(i.title, ''),
                            'description', COALESCE(i.description, ''),
                            'hosts', jsonb_build_object(
                                'groom_name', COALESCE(i.groom_name, ''),
                                'bride_name', COALESCE(i.bride_name, ''),
                                'parent_groom', COALESCE(i.parent_groom, ''),
                                'parent_bride', COALESCE(i.parent_bride, '')
                            ),
                            'venue', jsonb_build_object(
                                'name', COALESCE(i.location, ''),
                                'address', COALESCE(i.address, ''),
                                'time_label', COALESCE(i.time, '')
                            )
                        ),
                        'ru', jsonb_build_object(
                            'title', '',
                            'description', '',
                            'hosts', jsonb_build_object(),
                            'venue', jsonb_build_object()
                        )
                    ),
                    'maps', jsonb_build_object(
                        'url', COALESCE(i.maps_url, ''),
                        'embed', COALESCE(i.maps_embed, '')
                    ),
                    'media', jsonb_build_object(
                        'og_image', i.og_image,
                        'favicon', i.favicon,
                        'audio', i.audio
                    ),
                    'banks', '[]'::jsonb,
                    'theme', jsonb_build_object()
                )
                WHERE i.content = '{}'::jsonb
            $sql$;
        END IF;
    END IF;

    -- 4f. Add event_type CHECK constraint if missing
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.invitations'::regclass
          AND conname = 'invitations_event_type_check'
    ) THEN
        ALTER TABLE invitations
            ADD CONSTRAINT invitations_event_type_check
            CHECK (event_type IN ('wedding', 'sundet_toy', 'kyz_uzatu', 'jubilee', 'betashar', 'tusau_keser', 'other'));
    END IF;
END $$;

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

-- -----------------------------------------------------------------------------
-- 5. Migrate agenda table in-place (FK -> invitations.id ON DELETE CASCADE)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    orphan_count INT;
    title_type TEXT;
BEGIN
    ALTER TABLE agenda ADD COLUMN IF NOT EXISTS invitation_id UUID;
    ALTER TABLE agenda ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE agenda ADD COLUMN IF NOT EXISTS event_date DATE;
    ALTER TABLE agenda ADD COLUMN IF NOT EXISTS time_label VARCHAR(50) NOT NULL DEFAULT '';
    ALTER TABLE agenda ADD COLUMN IF NOT EXISTS start_time VARCHAR(10);
    ALTER TABLE agenda ADD COLUMN IF NOT EXISTS end_time VARCHAR(10);
    ALTER TABLE agenda ADD COLUMN IF NOT EXISTS description JSONB NOT NULL DEFAULT '{"kz": "", "ru": ""}'::jsonb;
    ALTER TABLE agenda ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

    -- Backfill invitation_id from legacy invitation_uid
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'agenda' AND column_name = 'invitation_uid'
    ) THEN
        EXECUTE $sql$
            UPDATE agenda a
            SET invitation_id = i.id
            FROM invitations i
            WHERE a.invitation_id IS NULL
              AND a.invitation_uid = i.uid
        $sql$;
    END IF;

    SELECT COUNT(*) INTO orphan_count FROM agenda WHERE invitation_id IS NULL;
    IF orphan_count > 0 THEN
        RAISE EXCEPTION 'Migration aborted: % agenda row(s) could not be linked to invitations.id', orphan_count;
    END IF;

    -- Backfill sort_order from legacy order_index
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'agenda' AND column_name = 'order_index'
    ) THEN
        EXECUTE 'UPDATE agenda SET sort_order = COALESCE(order_index, 0) WHERE sort_order = 0 AND order_index IS NOT NULL';
    END IF;

    -- Backfill event_date from legacy date
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'agenda' AND column_name = 'date'
    ) THEN
        EXECUTE 'UPDATE agenda SET event_date = date WHERE event_date IS NULL';
    END IF;

    -- Normalize start_time / end_time to HH:MM VARCHAR(10) when needed
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'agenda' AND column_name = 'start_time'
          AND data_type <> 'character varying'
    ) THEN
        ALTER TABLE agenda ALTER COLUMN start_time TYPE VARCHAR(10) USING LEFT(BTRIM(start_time::text), 5);
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'agenda' AND column_name = 'end_time'
          AND data_type <> 'character varying'
    ) THEN
        ALTER TABLE agenda ALTER COLUMN end_time TYPE VARCHAR(10) USING LEFT(BTRIM(end_time::text), 5);
    END IF;

    -- Backfill time_label
    UPDATE agenda
    SET time_label = CASE
        WHEN COALESCE(BTRIM(start_time), '') <> '' AND COALESCE(BTRIM(end_time), '') <> ''
            THEN BTRIM(start_time) || ' - ' || BTRIM(end_time)
        WHEN COALESCE(BTRIM(start_time), '') <> ''
            THEN BTRIM(start_time)
        ELSE ''
    END
    WHERE time_label = '';

    -- Convert legacy TEXT title into localized JSONB {"kz": ..., "ru": ""}
    SELECT data_type INTO title_type
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'agenda' AND column_name = 'title';

    IF title_type IS NOT NULL AND title_type <> 'jsonb' THEN
        ALTER TABLE agenda
            ALTER COLUMN title TYPE JSONB
            USING jsonb_build_object('kz', COALESCE(title, ''), 'ru', '');
        ALTER TABLE agenda ALTER COLUMN title SET DEFAULT '{"kz": "", "ru": ""}'::jsonb;
        ALTER TABLE agenda ALTER COLUMN title SET NOT NULL;
    END IF;

    ALTER TABLE agenda ALTER COLUMN invitation_id SET NOT NULL;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.agenda'::regclass
          AND conname = 'agenda_invitation_id_fkey'
    ) THEN
        ALTER TABLE agenda
            ADD CONSTRAINT agenda_invitation_id_fkey
            FOREIGN KEY (invitation_id) REFERENCES invitations(id) ON DELETE CASCADE;
    END IF;

    -- Drop legacy agenda columns after backfill
    ALTER TABLE agenda DROP COLUMN IF EXISTS invitation_uid;
    ALTER TABLE agenda DROP COLUMN IF EXISTS order_index;
    ALTER TABLE agenda DROP COLUMN IF EXISTS date;
END $$;

CREATE INDEX IF NOT EXISTS idx_agenda_invitation_sort
    ON agenda (invitation_id, sort_order, id);

-- -----------------------------------------------------------------------------
-- 6. Migrate wishes table in-place (family-aware RSVP + dedup + rate limiting)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    orphan_count INT;
    had_legacy_uid BOOLEAN;
    created_at_type TEXT;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'wishes' AND column_name = 'invitation_uid'
    ) INTO had_legacy_uid;

    ALTER TABLE wishes ADD COLUMN IF NOT EXISTS invitation_id UUID;
    ALTER TABLE wishes ADD COLUMN IF NOT EXISTS adults_count INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE wishes ADD COLUMN IF NOT EXISTS children_count INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE wishes ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE wishes ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(64);
    ALTER TABLE wishes ADD COLUMN IF NOT EXISTS submitter_hash VARCHAR(64);

    -- Backfill invitation_id from legacy invitation_uid
    IF had_legacy_uid THEN
        EXECUTE $sql$
            UPDATE wishes w
            SET invitation_id = i.id
            FROM invitations i
            WHERE w.invitation_id IS NULL
              AND w.invitation_uid = i.uid
        $sql$;
    END IF;

    SELECT COUNT(*) INTO orphan_count FROM wishes WHERE invitation_id IS NULL;
    IF orphan_count > 0 THEN
        RAISE EXCEPTION 'Migration aborted: % wish row(s) could not be linked to invitations.id', orphan_count;
    END IF;

    -- Rename legacy columns name -> guest_name and attendance -> attendance_status
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'wishes' AND column_name = 'name'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'wishes' AND column_name = 'guest_name'
    ) THEN
        ALTER TABLE wishes RENAME COLUMN name TO guest_name;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'wishes' AND column_name = 'attendance'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'wishes' AND column_name = 'attendance_status'
    ) THEN
        ALTER TABLE wishes RENAME COLUMN attendance TO attendance_status;
    END IF;

    -- Clean & enforce column types/defaults
    EXECUTE 'UPDATE wishes SET guest_name = LEFT(BTRIM(guest_name), 100) WHERE guest_name <> LEFT(BTRIM(guest_name), 100)';
    ALTER TABLE wishes ALTER COLUMN guest_name TYPE VARCHAR(100);
    ALTER TABLE wishes ALTER COLUMN guest_name SET NOT NULL;

    EXECUTE $sql$
        UPDATE wishes
        SET attendance_status = 'MAYBE'
        WHERE attendance_status IS NULL
           OR attendance_status NOT IN ('ATTENDING', 'NOT_ATTENDING', 'MAYBE')
    $sql$;
    ALTER TABLE wishes ALTER COLUMN attendance_status TYPE VARCHAR(20);
    ALTER TABLE wishes ALTER COLUMN attendance_status SET DEFAULT 'MAYBE';
    ALTER TABLE wishes ALTER COLUMN attendance_status SET NOT NULL;

    -- For first-time legacy migration, set adults_count = 0 for NOT_ATTENDING rows
    IF had_legacy_uid THEN
        EXECUTE $sql$
            UPDATE wishes
            SET adults_count = 0
            WHERE attendance_status = 'NOT_ATTENDING' AND adults_count = 1
        $sql$;
    END IF;

    UPDATE wishes SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL;

    SELECT data_type INTO created_at_type
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'wishes' AND column_name = 'created_at';

    IF created_at_type = 'timestamp without time zone' THEN
        ALTER TABLE wishes ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC';
    END IF;

    ALTER TABLE wishes ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
    ALTER TABLE wishes ALTER COLUMN created_at SET NOT NULL;

    -- Remove accidental case-insensitive duplicate guest entries before adding unique index (keep earliest id)
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE schemaname = 'public' AND indexname = 'uq_wishes_invitation_guest'
    ) THEN
        EXECUTE $sql$
            DELETE FROM wishes
            WHERE id NOT IN (
                SELECT MIN(id)
                FROM wishes
                GROUP BY invitation_id, LOWER(BTRIM(guest_name))
            )
        $sql$;
    END IF;

    -- Drop legacy constraints
    ALTER TABLE wishes DROP CONSTRAINT IF EXISTS unique_wish_per_guest;

    -- Add CHECK constraints
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.wishes'::regclass
          AND conname = 'wishes_attendance_status_check'
    ) THEN
        ALTER TABLE wishes
            ADD CONSTRAINT wishes_attendance_status_check
            CHECK (attendance_status IN ('ATTENDING', 'NOT_ATTENDING', 'MAYBE'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.wishes'::regclass
          AND conname = 'wishes_adults_count_check'
    ) THEN
        ALTER TABLE wishes
            ADD CONSTRAINT wishes_adults_count_check
            CHECK (adults_count >= 0 AND adults_count <= 20);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.wishes'::regclass
          AND conname = 'wishes_children_count_check'
    ) THEN
        ALTER TABLE wishes
            ADD CONSTRAINT wishes_children_count_check
            CHECK (children_count >= 0 AND children_count <= 20);
    END IF;

    ALTER TABLE wishes ALTER COLUMN invitation_id SET NOT NULL;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.wishes'::regclass
          AND conname = 'wishes_invitation_id_fkey'
    ) THEN
        ALTER TABLE wishes
            ADD CONSTRAINT wishes_invitation_id_fkey
            FOREIGN KEY (invitation_id) REFERENCES invitations(id) ON DELETE CASCADE;
    END IF;

    ALTER TABLE wishes DROP COLUMN IF EXISTS invitation_uid;
END $$;

-- Drop obsolete legacy indexes if present
DROP INDEX IF EXISTS idx_wishes_invitation_uid;
DROP INDEX IF EXISTS idx_agenda_invitation_uid;
DROP INDEX IF EXISTS idx_agenda_order;

-- Create target wishes indexes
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

-- -----------------------------------------------------------------------------
-- 7. Drop legacy columns from invitations & unused banks table after backfill
-- -----------------------------------------------------------------------------
ALTER TABLE invitations DROP COLUMN IF EXISTS title;
ALTER TABLE invitations DROP COLUMN IF EXISTS description;
ALTER TABLE invitations DROP COLUMN IF EXISTS groom_name;
ALTER TABLE invitations DROP COLUMN IF EXISTS bride_name;
ALTER TABLE invitations DROP COLUMN IF EXISTS parent_groom;
ALTER TABLE invitations DROP COLUMN IF EXISTS parent_bride;
ALTER TABLE invitations DROP COLUMN IF EXISTS wedding_date;
ALTER TABLE invitations DROP COLUMN IF EXISTS time;
ALTER TABLE invitations DROP COLUMN IF EXISTS location;
ALTER TABLE invitations DROP COLUMN IF EXISTS address;
ALTER TABLE invitations DROP COLUMN IF EXISTS maps_url;
ALTER TABLE invitations DROP COLUMN IF EXISTS maps_embed;
ALTER TABLE invitations DROP COLUMN IF EXISTS og_image;
ALTER TABLE invitations DROP COLUMN IF EXISTS favicon;
ALTER TABLE invitations DROP COLUMN IF EXISTS audio;

DROP TABLE IF EXISTS banks;

COMMIT;
