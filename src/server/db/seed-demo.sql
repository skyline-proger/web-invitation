-- =============================================================================
-- Idempotent Realistic Kazakh Demo Seeds (MyShaqyru.kz)
-- =============================================================================
-- Maintains 3 clean, realistic demo invitations for client previews:
--   1. `demo`        — wedding / classic-floral     (Бауыржан мен Айзере, Атырау)
--   2. `demo-uzatu`  — kyz_uzatu / kazakh-royal     (Әминаның қыз ұзату тойы, Алматы)
--   3. `demo-sundet` — sundet_toy / minimal-editorial (Әлиханның сүндет тойы, Астана)
--
-- Re-running this script is completely idempotent:
--   - Never touches `atyrau-toy-2026` or any other non-demo invitation.
--   - Upserts the 3 demo invitations and cleanly resets their agenda & wishes
--     so joke/test entries are removed and counts stay exact.
-- =============================================================================

BEGIN;

DO $$
DECLARE
    demo_id UUID;
    uzatu_id UUID;
    sundet_id UUID;

    demo_content JSONB := '{
      "default_locale": "kz",
      "locales": {
        "kz": {
          "title": "Бауыржан мен Айзеренің үйлену тойы",
          "description": "Құрметті ағайын-туыс, бауырлар, құда-жекжат, нағашы-жиен, дос-жаран! Сіздерді балаларымыз Бауыржан мен Айзеренің шаңырақ көтеру тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!",
          "hosts": {
            "groom_name": "Бауыржан",
            "bride_name": "Айзере",
            "parent_groom": "Ерлан & Гүлмира",
            "parent_bride": "Нұрлан & Салтанат"
          },
          "venue": {
            "name": "Салтанат сарайы",
            "address": "Әбілқайыр хан даңғылы 79, Атырау",
            "time_label": "18:00 - 00:00"
          }
        },
        "ru": {
          "title": "Свадьба Бауыржана и Айзере",
          "description": "Дорогие родные, близкие и друзья! Приглашаем вас разделить с нами радость этого особенного дня и стать почётными гостями на свадьбе наших детей Бауыржана и Айзере!",
          "hosts": {
            "groom_name": "Бауыржан",
            "bride_name": "Айзере",
            "parent_groom": "Ерлан & Гульмира",
            "parent_bride": "Нурлан & Салтанат"
          },
          "venue": {
            "name": "Салтанат сарайы",
            "address": "пр. Абылхайыр хана 79, Атырау",
            "time_label": "18:00 - 00:00"
          }
        }
      },
      "maps": {
        "url": "https://2gis.kz/atyrau",
        "embed": "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2716.0!2d51.9235!3d47.0945!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDfCsDA1JzQwLjIiTiA1McKwNTUnMjQuNiJF!5e0!3m2!1skk!2skz!4v1700000000000!5m2!1skk!2skz"
      },
      "media": {
        "og_image": "/images/og-image.jpg",
        "favicon": "/images/favicon.ico",
        "audio": {
          "src": "https://ia600506.us.archive.org/17/items/leberch-invitation-wedding-375839/leberch-invitation-wedding-375839.mp3",
          "title": "Wedding Song",
          "autoplay": true,
          "loop": true
        }
      },
      "banks": [],
      "theme": {}
    }'::jsonb;

    uzatu_content JSONB := '{
      "default_locale": "kz",
      "locales": {
        "kz": {
          "title": "Әминаның қыз ұзату тойы",
          "description": "Құрметті ағайын-туыс, дос-жаран! Аяулы қызымыз Әминаның қыз ұзату тойына арналған салтанатты дастарханымыздың қадірлі қонағы болып, ақ баталарыңызды беруге шақырамыз!",
          "hosts": {
            "groom_name": "Данияр",
            "bride_name": "Әмина",
            "parent_groom": "Мұрат & Айгүл",
            "parent_bride": "Қайрат & Жанар"
          },
          "venue": {
            "name": "Ақсарай мейрамханасы",
            "address": "Әл-Фараби даңғылы 118, Алматы",
            "time_label": "17:30 - 23:00"
          }
        },
        "ru": {
          "title": "Қыз ұзату Амины",
          "description": "Дорогие родные и близкие! Приглашаем вас на торжественный вечер Қыз ұзату нашей любимой дочери Амины, чтобы вместе проводить её в новую жизнь с тёплыми пожеланиями и благословением!",
          "hosts": {
            "groom_name": "Данияр",
            "bride_name": "Амина",
            "parent_groom": "Мурат & Айгуль",
            "parent_bride": "Кайрат & Жанар"
          },
          "venue": {
            "name": "Ресторан Ақсарай",
            "address": "пр. Аль-Фараби 118, Алматы",
            "time_label": "17:30 - 23:00"
          }
        }
      },
      "maps": {
        "url": "https://2gis.kz/almaty",
        "embed": "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2907.0!2d76.9286!3d43.2220!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDPCsDEzJzE5LjIiTiA3NsKwNTUnNDMuMCJF!5e0!3m2!1skk!2skz!4v1700000000000!5m2!1skk!2skz"
      },
      "media": {
        "og_image": "/images/og-image.jpg",
        "favicon": "/images/favicon.ico",
        "audio": {
          "src": "https://ia600506.us.archive.org/17/items/leberch-invitation-wedding-375839/leberch-invitation-wedding-375839.mp3",
          "title": "Qyz Uzatu Melody",
          "autoplay": true,
          "loop": true
        }
      },
      "banks": [],
      "theme": {}
    }'::jsonb;

    sundet_content JSONB := '{
      "default_locale": "kz",
      "locales": {
        "kz": {
          "title": "Әлиханның сүндет тойы",
          "description": "Құрметті ағайын-туыс, дос-жаран! Көз қуанышымыз, батыр ұлымыз Әлиханның сүндет тойына арналған ақ дастарханымызға келіп, ақ баталарыңызды беріп, қуанышымызға ортақ болыңыздар!",
          "hosts": {
            "groom_name": "Әлихан",
            "bride_name": "",
            "parent_groom": "Талғат & Динара",
            "parent_bride": ""
          },
          "venue": {
            "name": "Хан Шатыр Банкет Залы",
            "address": "Тұран даңғылы 37, Астана",
            "time_label": "14:00 - 19:00"
          }
        },
        "ru": {
          "title": "Сүндет той Алихана",
          "description": "Дорогие родные и друзья! Приглашаем вас разделить нашу радость и поздравить нашего сына Алихана со знаменательным днём — Сүндет той!",
          "hosts": {
            "groom_name": "Алихан",
            "bride_name": "",
            "parent_groom": "Талгат & Динара",
            "parent_bride": ""
          },
          "venue": {
            "name": "Банкетный зал Хан Шатыр",
            "address": "пр. Туран 37, Астана",
            "time_label": "14:00 - 19:00"
          }
        }
      },
      "maps": {
        "url": "https://2gis.kz/astana",
        "embed": "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2503.0!2d71.4039!3d51.1325!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNTHCsDA3JzU3LjAiTiA3McKwMjQnMTQuMCJF!5e0!3m2!1skk!2skz!4v1700000000000!5m2!1skk!2skz"
      },
      "media": {
        "og_image": "/images/og-image.jpg",
        "favicon": "/images/favicon.ico",
        "audio": {
          "src": "https://ia600506.us.archive.org/17/items/leberch-invitation-wedding-375839/leberch-invitation-wedding-375839.mp3",
          "title": "Sundet Toy Celebration",
          "autoplay": true,
          "loop": true
        }
      },
      "banks": [],
      "theme": {}
    }'::jsonb;
BEGIN
    -- =========================================================================
    -- 1. `demo` — Wedding (classic-floral)
    -- =========================================================================
    INSERT INTO invitations (
        uid, owner_id, event_type, template_id, is_active, event_date, content
    )
    VALUES (
        'demo', NULL, 'wedding', 'classic-floral', TRUE, DATE '2026-08-22', demo_content
    )
    ON CONFLICT (uid) DO UPDATE SET
        event_type  = EXCLUDED.event_type,
        template_id = EXCLUDED.template_id,
        is_active   = TRUE,
        event_date  = EXCLUDED.event_date,
        content     = EXCLUDED.content
    RETURNING id INTO demo_id;

    DELETE FROM agenda WHERE invitation_id = demo_id;
    INSERT INTO agenda (
        invitation_id, sort_order, event_date, time_label, start_time, end_time, title, description, location, address
    )
    SELECT
        demo_id, item.sort_order, DATE '2026-08-22', item.time_label, item.start_time, item.end_time,
        item.title::jsonb, item.description::jsonb, 'Салтанат сарайы', 'Әбілқайыр хан даңғылы 79, Атырау'
    FROM (
        VALUES
            (1, '18:00 - 19:00', '18:00', '19:00', '{"kz": "Қонақтарды қарсы алу", "ru": "Сбор гостей"}', '{"kz": "Фуршет және фотоаймақ", "ru": "Фуршет и фотозона"}'),
            (2, '19:00 - 20:00', '19:00', '20:00', '{"kz": "Тойдың ашылуы", "ru": "Открытие тоя"}', '{"kz": "Жас жұбайларды салтанатты қарсы алу", "ru": "Торжественный выход молодожёнов"}'),
            (3, '20:00 - 21:00', '20:00', '21:00', '{"kz": "Беташар рәсімі", "ru": "Обряд Беташар"}', '{"kz": "Дәстүрлі беташар және үлкендердің батасы", "ru": "Традиционный обряд и благословение старших"}'),
            (4, '21:00 - 00:00', '21:00', '00:00', '{"kz": "Мерекелік бағдарлама", "ru": "Праздничная программа"}', '{"kz": "Ән-би, ойындар және той тортын кесу", "ru": "Танцы, шоу-программа и разрезание торта"}')
    ) AS item(sort_order, time_label, start_time, end_time, title, description);

    DELETE FROM wishes WHERE invitation_id = demo_id;
    INSERT INTO wishes (
        invitation_id, guest_name, attendance_status, adults_count, children_count, message, is_public, created_at
    )
    VALUES
        (demo_id, 'Серік пен Гүлнар', 'ATTENDING', 2, 1, 'Бауыржан мен Айзере, шаңырақтарың биік, босағаларың берік болсын! Бақытты ғұмыр кешіңдер!', TRUE, CURRENT_TIMESTAMP - INTERVAL '6 days'),
        (demo_id, 'Айдос Қалдыбаев', 'ATTENDING', 2, 0, 'Құтты болсын! Жұптарың жазылмай, тату-тәтті өмір сүріңдер. Жұбайыммен міндетті түрде келеміз!', TRUE, CURRENT_TIMESTAMP - INTERVAL '5 days'),
        (demo_id, 'Мадина Сүлейменова', 'ATTENDING', 1, 0, 'Айзере, бақытың баянды болсын! Екеуіңе шексіз махаббат пен береке тілеймін!', TRUE, CURRENT_TIMESTAMP - INTERVAL '4 days'),
        (demo_id, 'Дәурен және Әсел', 'ATTENDING', 2, 2, 'Бауыржан мен Айзере, поздравляем от всей души! Пусть ваш дом всегда будет полон смеха, тепла и достатка.', TRUE, CURRENT_TIMESTAMP - INTERVAL '4 days' + INTERVAL '3 hours'),
        (demo_id, 'Жандос Төлегенов', 'ATTENDING', 1, 0, 'Досым, құтты болсын! Үлкен тойда кездескенше!', TRUE, CURRENT_TIMESTAMP - INTERVAL '3 days'),
        (demo_id, 'Ақмарал Нұрпейісова', 'NOT_ATTENDING', 0, 0, 'Шын жүректен құттықтаймын! Өкінішке қарай іссапарға байланысты келе алмаймын, бірақ бар жақсылықты тілеймін!', TRUE, CURRENT_TIMESTAMP - INTERVAL '2 days'),
        (demo_id, 'Ермек пен Шолпан', 'ATTENDING', 2, 1, 'Құдалар, той құтты болсын! Жас жұбайларға ұзақ ғұмыр, зор денсаулық тілейміз!', TRUE, CURRENT_TIMESTAMP - INTERVAL '2 days' + INTERVAL '5 hours'),
        (demo_id, 'Тимур Ахметов', 'ATTENDING', 2, 0, 'Поздравляем с созданием семьи! С огромной радостью придём разделить этот праздник вместе с вами.', TRUE, CURRENT_TIMESTAMP - INTERVAL '1 day'),
        (demo_id, 'Гүлназ Бекмұратова', 'NOT_ATTENDING', 0, 0, 'К сожалению, не сможем прилететь в эти даты, но мысленно с вами! Счастья и гармонии молодым!', TRUE, CURRENT_TIMESTAMP - INTERVAL '12 hours');

    -- =========================================================================
    -- 2. `demo-uzatu` — Kyz Uzatu (kazakh-royal)
    -- =========================================================================
    INSERT INTO invitations (
        uid, owner_id, event_type, template_id, is_active, event_date, content
    )
    VALUES (
        'demo-uzatu', NULL, 'kyz_uzatu', 'kazakh-royal', TRUE, DATE '2026-09-12', uzatu_content
    )
    ON CONFLICT (uid) DO UPDATE SET
        event_type  = EXCLUDED.event_type,
        template_id = EXCLUDED.template_id,
        is_active   = TRUE,
        event_date  = EXCLUDED.event_date,
        content     = EXCLUDED.content
    RETURNING id INTO uzatu_id;

    DELETE FROM agenda WHERE invitation_id = uzatu_id;
    INSERT INTO agenda (
        invitation_id, sort_order, event_date, time_label, start_time, end_time, title, description, location, address
    )
    SELECT
        uzatu_id, item.sort_order, DATE '2026-09-12', item.time_label, item.start_time, item.end_time,
        item.title::jsonb, item.description::jsonb, 'Ақсарай мейрамханасы', 'Әл-Фараби даңғылы 118, Алматы'
    FROM (
        VALUES
            (1, '17:30 - 18:30', '17:30', '18:30', '{"kz": "Қонақтарды қарсы алу", "ru": "Сбор гостей"}', '{"kz": "Құдалар мен қонақтарды қарсы алу, шай дастарханы", "ru": "Встреча сватов и гостей, приветственный фуршет"}'),
            (2, '18:30 - 19:30', '18:30', '19:30', '{"kz": "Әминаны ортаға шығару", "ru": "Торжественный выход невесты"}', '{"kz": "Қазақы дәстүрмен қызды таныстыру және тілектер", "ru": "Традиционный выход и тёплые поздравления"}'),
            (3, '19:30 - 21:30', '19:30', '21:30', '{"kz": "Той дастарханы және би", "ru": "Праздничный дастархан и танцы"}', '{"kz": "Ақ тілектер, жанды музыка және концерттік бөлім", "ru": "Тосты, живая музыка и праздничная программа"}'),
            (4, '21:30 - 23:00', '21:30', '23:00', '{"kz": "Сыңсу және ақ жол", "ru": "Сыңсу и проводы невесты"}', '{"kz": "Ақ жол төсеу, ақ бата беру және қызды шығарып салу", "ru": "Благословение родителей и торжественные проводы"}')
    ) AS item(sort_order, time_label, start_time, end_time, title, description);

    DELETE FROM wishes WHERE invitation_id = uzatu_id;
    INSERT INTO wishes (
        invitation_id, guest_name, attendance_status, adults_count, children_count, message, is_public, created_at
    )
    VALUES
        (uzatu_id, 'Айжан мен Берік', 'ATTENDING', 2, 0, 'Әминажан, барған жеріңде бағың ашылсын! Қайрат пен Жанар, қыздарыңның бақыты баянды болсын!', TRUE, CURRENT_TIMESTAMP - INTERVAL '4 days'),
        (uzatu_id, 'Сәуле Омарова', 'ATTENDING', 1, 0, 'Ақ жол тілеймін, Әмина! Жаңа шаңырақта сыйлы келін, бақытты жар бол!', TRUE, CURRENT_TIMESTAMP - INTERVAL '3 days'),
        (uzatu_id, 'Нұрбек пен Әлия', 'ATTENDING', 2, 1, 'Қыз ұзату тойы құтты болсын! Әмина мен Даниярға бақытты, берекелі өмір тілейміз!', TRUE, CURRENT_TIMESTAMP - INTERVAL '2 days'),
        (uzatu_id, 'Диляра Касимова', 'ATTENDING', 1, 0, 'Дорогая Амина, пусть новая глава твоей жизни будет светлой и счастливой! С радостью буду на вечере!', TRUE, CURRENT_TIMESTAMP - INTERVAL '1 day'),
        (uzatu_id, 'Қуаныш Әбілов', 'NOT_ATTENDING', 0, 0, 'Құтты болсын! Жол сапарда болғандықтан қатыса алмаймын, бірақ баршаңызға ақ тілегімді жолдаймын!', TRUE, CURRENT_TIMESTAMP - INTERVAL '8 hours');

    -- =========================================================================
    -- 3. `demo-sundet` — Sundet Toy (minimal-editorial)
    -- =========================================================================
    INSERT INTO invitations (
        uid, owner_id, event_type, template_id, is_active, event_date, content
    )
    VALUES (
        'demo-sundet', NULL, 'sundet_toy', 'minimal-editorial', TRUE, DATE '2026-10-10', sundet_content
    )
    ON CONFLICT (uid) DO UPDATE SET
        event_type  = EXCLUDED.event_type,
        template_id = EXCLUDED.template_id,
        is_active   = TRUE,
        event_date  = EXCLUDED.event_date,
        content     = EXCLUDED.content
    RETURNING id INTO sundet_id;

    DELETE FROM agenda WHERE invitation_id = sundet_id;
    INSERT INTO agenda (
        invitation_id, sort_order, event_date, time_label, start_time, end_time, title, description, location, address
    )
    SELECT
        sundet_id, item.sort_order, DATE '2026-10-10', item.time_label, item.start_time, item.end_time,
        item.title::jsonb, item.description::jsonb, 'Хан Шатыр Банкет Залы', 'Тұран даңғылы 37, Астана'
    FROM (
        VALUES
            (1, '14:00 - 15:00', '14:00', '15:00', '{"kz": "Қонақтарды қарсы алу", "ru": "Сбор гостей"}', '{"kz": "Қонақтарды қарсы алу және балалар фотоаймағы", "ru": "Встреча гостей и детская фотозона"}'),
            (2, '15:00 - 16:00', '15:00', '16:00', '{"kz": "Әлиханды ортаға шақыру", "ru": "Торжественный выход Алихана"}', '{"kz": "Атқа мінгізу рәсімі және үлкендердің ақ батасы", "ru": "Поздравление именинника и благословение старших"}'),
            (3, '16:00 - 17:30', '16:00', '17:30', '{"kz": "Той дастарханы және ойындар", "ru": "Праздничный дастархан и игры"}', '{"kz": "Балаларға арналған аниматорлар және отбасылық ойындар", "ru": "Детская шоу-программа и семейные конкурсы"}'),
            (4, '17:30 - 19:00', '17:30', '19:00', '{"kz": "Тойбастар және торт кесу", "ru": "Тойбастар и праздничный торт"}', '{"kz": "Сыйлықтар тарату және естелік суретке түсу", "ru": "Вручение тойбастара и памятные фото"}')
    ) AS item(sort_order, time_label, start_time, end_time, title, description);

    DELETE FROM wishes WHERE invitation_id = sundet_id;
    INSERT INTO wishes (
        invitation_id, guest_name, attendance_status, adults_count, children_count, message, is_public, created_at
    )
    VALUES
        (sundet_id, 'Асқар мен Жанна', 'ATTENDING', 2, 2, 'Әлихан батыр, азамат болып өс! Талғат пен Динара, ұлдарыңның қызығын көріңдер!', TRUE, CURRENT_TIMESTAMP - INTERVAL '5 days'),
        (sundet_id, 'Мейрамбек Сәрсенов', 'ATTENDING', 2, 1, 'Сүндет той құтты болсын! Әлиханға зор денсаулық, жарқын болашақ тілейміз!', TRUE, CURRENT_TIMESTAMP - INTERVAL '3 days'),
        (sundet_id, 'Лаура Искакова', 'ATTENDING', 1, 1, 'Поздравляем Алихана с Сүндет той! Пусть растёт смелым, здоровым и счастливым на радость родителям!', TRUE, CURRENT_TIMESTAMP - INTERVAL '2 days'),
        (sundet_id, 'Бақтияр мен Мәриям', 'ATTENDING', 2, 0, 'Азамат болып ер жетсін! Міндетті түрде келіп ақ батамызды береміз!', TRUE, CURRENT_TIMESTAMP - INTERVAL '1 day'),
        (sundet_id, 'Руслан Есенов', 'NOT_ATTENDING', 0, 0, 'Талғат, құтты болсын! Өкінішке қарай қалада болмаймын, Әлиханға бар жақсылықты тілеймін!', TRUE, CURRENT_TIMESTAMP - INTERVAL '6 hours');
END $$;

COMMIT;
