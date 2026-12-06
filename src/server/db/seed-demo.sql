-- =============================================================================
-- Idempotent Clean Demo Event Seed (MyShaqyru.kz)
-- =============================================================================
-- Clones the structure of `atyrau-toy-2026` (invitation metadata + 4 agenda
-- items) into a clean `uid = 'demo'` invitation (`is_active = TRUE`,
-- `template_id = 'classic-floral'`, 0 initial wishes) so `myshaqyru.kz/demo`
-- can be used safely for client demos without modifying live wedding data.
--
-- Falls back to clean built-in demo wedding data (4 agenda items) when
-- `atyrau-toy-2026` is not present (e.g., fresh local database).
--
-- Re-running this script is completely idempotent:
--   - Never modifies `atyrau-toy-2026` or copies its wishes.
--   - Never duplicates `demo` or its agenda rows.
-- =============================================================================

BEGIN;

DO $$
DECLARE
    src_inv RECORD;
    demo_id UUID;
    demo_agenda_count INTEGER;
    fallback_content JSONB := '{
      "default_locale": "kz",
      "locales": {
        "kz": {
          "title": "Арман мен Әселдің үйлену тойы (Демо)",
          "description": "Құрметті ағайын-туыс, дос-жаран! Сіздерді ортақ қуанышымызға шақырамыз!",
          "hosts": {
            "groom_name": "Арман",
            "bride_name": "Әсел",
            "parent_groom": "Серік & Гүлнар",
            "parent_bride": "Марат & Айгүл"
          },
          "venue": {
            "name": "Салтанат сарайы",
            "address": "Әбілқайыр хан даңғылы 79, Атырау",
            "time_label": "18:00 - 00:00"
          }
        },
        "ru": {
          "title": "Свадьба Армана и Асель (Демо)",
          "description": "Дорогие родные и близкие! Приглашаем вас разделить с нами радость этого дня!",
          "hosts": {
            "groom_name": "Арман",
            "bride_name": "Асель",
            "parent_groom": "Серик & Гульнар",
            "parent_bride": "Марат & Айгуль"
          },
          "venue": {
            "name": "Салтанат сарайы",
            "address": "пр. Абылхайыр хана 79, Атырау",
            "time_label": "18:00 - 00:00"
          }
        }
      },
      "maps": {
        "url": "https://maps.app.goo.gl/example",
        "embed": "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2716.0!2d51.9235!3d47.0945!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDfCsDA1JzQwLjIiTiA1McKwNTUnMjQuNiJF!5e0!3m2!1skk!2skz!4v1700000000000!5m2!1skk!2skz"
      },
      "media": {
        "og_image": "/images/og-image.jpg",
        "favicon": "/images/favicon.ico",
        "audio": {
          "src": "/audio/fulfilling-humming.mp3",
          "title": "Wedding Song",
          "autoplay": true,
          "loop": true
        }
      },
      "banks": [],
      "theme": {}
    }'::jsonb;
BEGIN
    -- 1. Read-only lookup of the production reference event
    SELECT id, event_type, event_date, content
    INTO src_inv
    FROM invitations
    WHERE uid = 'atyrau-toy-2026'
    LIMIT 1;

    -- 2. Create `demo` invitation if it does not already exist
    IF src_inv.id IS NOT NULL THEN
        INSERT INTO invitations (
            uid,
            owner_id,
            event_type,
            template_id,
            is_active,
            event_date,
            content
        )
        VALUES (
            'demo',
            NULL,
            src_inv.event_type,
            'classic-floral',
            TRUE,
            src_inv.event_date,
            src_inv.content
        )
        ON CONFLICT (uid) DO NOTHING;
    ELSE
        INSERT INTO invitations (
            uid,
            owner_id,
            event_type,
            template_id,
            is_active,
            event_date,
            content
        )
        VALUES (
            'demo',
            NULL,
            'wedding',
            'classic-floral',
            TRUE,
            DATE '2026-08-22',
            fallback_content
        )
        ON CONFLICT (uid) DO NOTHING;
    END IF;

    -- 3. Ensure canonical active/template flags on `demo`
    UPDATE invitations
    SET is_active = TRUE,
        template_id = 'classic-floral'
    WHERE uid = 'demo'
      AND (is_active IS DISTINCT FROM TRUE OR template_id IS DISTINCT FROM 'classic-floral');

    SELECT id INTO demo_id FROM invitations WHERE uid = 'demo';

    -- 4. Seed agenda items once (idempotent: skip if demo already has agenda rows)
    SELECT COUNT(*)::int
    INTO demo_agenda_count
    FROM agenda
    WHERE invitation_id = demo_id;

    IF demo_agenda_count = 0 THEN
        IF src_inv.id IS NOT NULL AND EXISTS (
            SELECT 1 FROM agenda WHERE invitation_id = src_inv.id
        ) THEN
            INSERT INTO agenda (
                invitation_id,
                sort_order,
                event_date,
                time_label,
                start_time,
                end_time,
                title,
                description,
                location,
                address
            )
            SELECT
                demo_id,
                a.sort_order,
                a.event_date,
                a.time_label,
                a.start_time,
                a.end_time,
                a.title,
                a.description,
                a.location,
                a.address
            FROM agenda a
            WHERE a.invitation_id = src_inv.id
            ORDER BY a.sort_order ASC, a.id ASC;
        ELSE
            INSERT INTO agenda (
                invitation_id,
                sort_order,
                event_date,
                time_label,
                start_time,
                end_time,
                title,
                description,
                location,
                address
            )
            SELECT
                demo_id,
                item.sort_order,
                DATE '2026-08-22',
                item.time_label,
                item.start_time,
                item.end_time,
                item.title::jsonb,
                item.description::jsonb,
                'Салтанат сарайы',
                'Әбілқайыр хан даңғылы 79, Атырау'
            FROM (
                VALUES
                    (1, '18:00 - 19:00', '18:00', '19:00', '{"kz": "Қонақтарды қарсы алу", "ru": "Сбор гостей"}', '{"kz": "Фуршет және фотоаймақ", "ru": "Фуршет и фотозона"}'),
                    (2, '19:00 - 20:00', '19:00', '20:00', '{"kz": "Тойдың ашылуы", "ru": "Открытие тоя"}', '{"kz": "Жас жұбайларды қарсы алу", "ru": "Торжественный выход молодоженов"}'),
                    (3, '20:00 - 21:00', '20:00', '21:00', '{"kz": "Беташар рәсімі", "ru": "Обряд Беташар"}', '{"kz": "Дәстүрлі беташар рәсімі", "ru": "Традиционный обряд Беташар"}'),
                    (4, '21:00 - 00:00', '21:00', '00:00', '{"kz": "Би және мерекелік бағдарлама", "ru": "Танцы и праздничная программа"}', '{"kz": "Концерттік бағдарлама және торт кесу", "ru": "Шоу-программа и разрезание торта"}')
            ) AS item(sort_order, time_label, start_time, end_time, title, description);
        END IF;
    END IF;
END $$;

COMMIT;
