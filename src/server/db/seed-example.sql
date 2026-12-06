-- =============================================================================
-- Example Seed: Adding a New Multi-Tenant Event Invitation (MyShaqyru.kz)
-- =============================================================================
-- Supports event_type values:
--   wedding | sundet_toy | kyz_uzatu | jubilee | betashar | tusau_keser | other
-- =============================================================================

BEGIN;

-- 1. Optional: create or reuse client owner record
WITH owner_row AS (
    INSERT INTO users (email, phone, name)
    VALUES ('client@example.kz', '+77010000000', 'Асхат & Жанар')
    ON CONFLICT DO NOTHING
    RETURNING id
),
inv AS (
    INSERT INTO invitations (
        uid,
        owner_id,
        event_type,
        template_id,
        is_active,
        event_date,
        content
    ) VALUES (
        'demo-toy-2026',
        (SELECT id FROM owner_row LIMIT 1),
        'wedding',
        'classic-floral',
        TRUE,
        '2026-08-22',
        '{
          "default_locale": "kz",
          "locales": {
            "kz": {
              "title": "Арман мен Әселдің үйлену тойы",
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
              "title": "Свадьба Армана и Асель",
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
            "embed": "https://www.google.com/maps/embed?pb=..."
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
        }'::jsonb
    )
    RETURNING id
)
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
    inv.id,
    item.sort_order,
    '2026-08-22'::date,
    item.time_label,
    item.start_time,
    item.end_time,
    item.title::jsonb,
    item.description::jsonb,
    'Салтанат сарайы',
    'Атырау қ.'
FROM inv
CROSS JOIN (
    VALUES
        (1, '18:00 - 19:00', '18:00', '19:00', '{"kz": "Қонақтарды қарсы алу", "ru": "Сбор гостей"}', '{"kz": "Фуршет және фотоаймақ", "ru": "Фуршет и фотозона"}'),
        (2, '19:00 - 20:00', '19:00', '20:00', '{"kz": "Тойдың ашылуы", "ru": "Открытие тоя"}', '{"kz": "", "ru": ""}'),
        (3, '20:00 - 21:00', '20:00', '21:00', '{"kz": "Беташар рәсімі", "ru": "Обряд Беташар"}', '{"kz": "", "ru": ""}')
) AS item(sort_order, time_label, start_time, end_time, title, description);

COMMIT;
