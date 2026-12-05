-- Analytics & demand history seed (UC18 dashboard + UC17 demand model).
-- 120 days of past COMPLETED showtimes (Asia/Ho_Chi_Minh), PAID orders, CHECKED_IN tickets,
-- attached F&B orders and standalone (counter) F&B orders.
-- Idempotent: exits immediately if any order with code 'HIST-%' already exists.
-- Reproducible: setseed(0.42).
--
-- SIMULATED DATA. Occupancy follows the known rules below so that the UC17 model can be checked against
-- them (see docs/superpowers/plans/2026-12-04-uc17-ai-showtime-optimization.md, section 4b).
--   Movies: 10 fictional ARCHIVED movies (ids 9001-9010, dates relative to the run day) cover the past;
--           NOW_SHOWING movies are used from their real release_date. A movie is only scheduled while it runs.
--   Pick:   each (day, room, slot) draws one running movie with matching format (any running movie if none),
--           weight = 0.5 + exp(-weeks/3) + hype, x0.1 if already shown that day; slots visited in random order.
--   Times:  target slots 10:00 / 14:00 / 18:30 / 21:30; start = max(slot, previous end + 15 min) rounded up to
--           5 min; a showtime is dropped if end + 15 min passes 01:00 (UC14 rules).
--   Fill:   base[slot] + weekend(Fri-Sun)*w_weekend[slot] + horror[slot] + family[slot] + romance[slot]
--           + t18[slot] + 0.25*exp(-weeks_since_release/3) + 0.10*IMAX + 0.15*public_holiday
--           + 0.12*school_break*family + event bonus + hype + N(0, 0.06), clipped to [0.03, 1.00].
--           family = Hoat Hinh or Gia Dinh genre. hype is per movie and stored nowhere.
--
-- Cleanup (return a demo DB to real-only numbers). Seeded showtimes have no marker of their own:
-- they are the ones whose orders are all 'HIST-%'. Tickets/F&B lines cascade from their parents;
-- showtimes are RESTRICTed, so delete them before the archived movies. Run in one transaction:
--   BEGIN;
--   CREATE TEMP TABLE hist_st ON COMMIT DROP AS
--     SELECT DISTINCT showtime_id AS id FROM booking_orders WHERE order_code LIKE 'HIST-%'
--     EXCEPT SELECT showtime_id FROM booking_orders WHERE order_code NOT LIKE 'HIST-%';
--   DELETE FROM fnb_orders WHERE pos_receipt_code LIKE 'HISTF-%' OR pos_receipt_code LIKE 'HISTS-%';
--   DELETE FROM tickets WHERE ticket_code LIKE 'HST-%';
--   DELETE FROM booking_orders WHERE order_code LIKE 'HIST-%';
--   DELETE FROM showtimes WHERE id IN (SELECT id FROM hist_st) AND status = 'COMPLETED';
--   DELETE FROM showtimes WHERE movie_id BETWEEN 9001 AND 9010 AND status = 'COMPLETED';
--   DELETE FROM movies WHERE id BETWEEN 9001 AND 9010;
--   COMMIT;
DO $seed$
DECLARE
    rec record;
    cur_st bigint := -1;
    g bigint := 0;
    remaining int := 0;
    v_tz constant text := 'Asia/Ho_Chi_Minh';
    v_today date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
    v_days constant int := 120;
    v_buffer constant interval := interval '15 minutes';
    v_room bigint := -1;
    v_prev_end timestamptz;
    v_start timestamptz;
    v_end timestamptz;
BEGIN
    IF EXISTS (SELECT 1 FROM booking_orders WHERE order_code LIKE 'HIST-%') THEN
        RAISE NOTICE 'analytics-history: HIST- data already present, skipping';
        RETURN;
    END IF;

    PERFORM setseed(0.42);

    -- 0a. Archived movies that ran before the current catalog (fictional; hidden from customers)
    CREATE TEMP TABLE tmp_arch (id bigint, title text, duration int, age text, start_off int, end_off int,
                                hype numeric, poster_url text, genres text[], formats text[]) ON COMMIT DROP;
    INSERT INTO tmp_arch VALUES
        (9001, 'Biên Giới Sao Hỏa',        128, 'T13', 135, 90,  0.10, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9001', ARRAY['hanh-dong','khoa-hoc-vien-tuong'], ARRAY['2D','3D','IMAX']),
        (9002, 'Chú Mèo Phiêu Lưu Ký',     98,  'P',   130, 88,  0.05, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9002', ARRAY['hoat-hinh','gia-dinh'],           ARRAY['2D','3D']),
        (9003, 'Tiếng Gọi Từ Giếng Cổ',    104, 'T18', 122, 80, -0.05, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9003', ARRAY['kinh-di'],                        ARRAY['2D','3D']),
        (9004, 'Hẹn Em Mùa Hạ',            112, 'T13', 100, 60, -0.10, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9004', ARRAY['tinh-cam','hai-huoc'],            ARRAY['2D']),
        (9005, 'Mật Lệnh Đỏ',              142, 'T16', 92,  50,  0.15, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9005', ARRAY['hanh-dong','phieu-luu'],          ARRAY['2D','IMAX']),
        (9006, 'Rồng Nhỏ Và Đảo Mây',      101, 'P',   80,  40,  0.00, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9006', ARRAY['hoat-hinh','phieu-luu'],          ARRAY['2D','3D']),
        (9007, 'Đêm Thứ Bảy Mươi Bảy',     115, 'T18', 58,  14,  0.12, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9007', ARRAY['kinh-di','trinh-tham'],           ARRAY['2D','3D','IMAX']),
        (9008, 'Mái Nhà Của Ba',           120, 'K',   65,  25, -0.08, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9008', ARRAY['gia-dinh','tam-ly'],              ARRAY['2D']),
        (9009, 'Những Lá Thư Không Gửi',   118, 'T16', 48,  8,   0.04, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9009', ARRAY['tinh-cam','tam-ly'],              ARRAY['2D','3D']),
        (9010, 'Cười Lên Nào Sếp Ơi',      96,  'T13', 40,  3,  -0.12, 'https://placehold.co/600x900/1f2937/ffffff?text=Archived+9010', ARRAY['hai-huoc'],                       ARRAY['2D']);

    INSERT INTO movies (id, title, synopsis, duration_minutes, release_date, age_rating, poster_url, status, language,
                        created_at, updated_at)
    SELECT a.id, a.title, '[Dữ liệu mô phỏng] Phim đã kết thúc suất chiếu, dùng cho lịch sử phân tích UC17/UC18.',
           a.duration, v_today - a.start_off, a.age, a.poster_url, 'ARCHIVED', 'Tiếng Việt',
           (v_today - a.start_off - 30)::timestamptz, (v_today - a.end_off)::timestamptz
    FROM tmp_arch a
    ON CONFLICT (id) DO UPDATE SET release_date = EXCLUDED.release_date,
                                  poster_url = EXCLUDED.poster_url,
                                  status = 'ARCHIVED';

    INSERT INTO movie_genres (movie_id, genre_id)
    SELECT a.id, gn.id FROM tmp_arch a CROSS JOIN LATERAL unnest(a.genres) s(slug) JOIN genres gn ON gn.slug = s.slug
    ON CONFLICT DO NOTHING;

    INSERT INTO movie_formats (movie_id, format)
    SELECT a.id, f FROM tmp_arch a CROSS JOIN LATERAL unnest(a.formats) f
    ON CONFLICT DO NOTHING;

    -- 0b. Special days (keep in sync with ML/calendar/special_days.csv: grp = genre_group, slots as times, bonus).
    --     slots: 0=10:00 1=14:00 2=18:30 3=21:30
    CREATE TEMP TABLE tmp_cal (d_from date, d_to date, kind text, code text, grp text, slots int[], bonus numeric)
        ON COMMIT DROP;
    INSERT INTO tmp_cal VALUES
        ('2026-06-01', '2026-09-04', 'SCHOOL_BREAK',   'SUMMER_BREAK', NULL,      NULL,    NULL),
        ('2026-09-01', '2026-09-02', 'PUBLIC_HOLIDAY', 'NATIONAL_DAY', NULL,      NULL,    NULL),
        ('2026-09-25', '2026-09-25', 'EVENT',          'MID_AUTUMN',   'FAMILY',  '{1,2}', 0.15),
        ('2026-10-20', '2026-10-20', 'EVENT',          'WOMENS_DAY',   'ROMANCE', '{2,3}', 0.15),
        ('2026-10-31', '2026-10-31', 'EVENT',          'HALLOWEEN',    'HORROR',  '{2,3}', 0.20),
        ('2027-01-01', '2027-01-01', 'PUBLIC_HOLIDAY', 'NEW_YEAR',     NULL,      NULL,    NULL),
        ('2027-04-30', '2027-05-01', 'PUBLIC_HOLIDAY', 'REUNIFICATION_LABOUR', NULL, NULL, NULL),
        ('2027-06-01', '2027-09-04', 'SCHOOL_BREAK',   'SUMMER_BREAK', NULL,      NULL,    NULL),
        ('2027-09-01', '2027-09-02', 'PUBLIC_HOLIDAY', 'NATIONAL_DAY', NULL,      NULL,    NULL),
        ('2027-10-20', '2027-10-20', 'EVENT',          'WOMENS_DAY',   'ROMANCE', '{2,3}', 0.15),
        ('2027-10-31', '2027-10-31', 'EVENT',          'HALLOWEEN',    'HORROR',  '{2,3}', 0.20);

    -- 0c. Movie parameters: running window, hidden hype, genre groups used by the fill rules
    CREATE TEMP TABLE tmp_mv ON COMMIT DROP AS
    WITH src AS (
        SELECT a.id AS movie_id, v_today - a.start_off AS run_start, v_today - a.end_off AS run_end, a.hype
        FROM tmp_arch a
        UNION ALL
        SELECT m.id, m.release_date, v_today - 1,
               CASE m.id WHEN 1 THEN 0.15 WHEN 2 THEN 0.08 WHEN 3 THEN 0.00 WHEN 4 THEN -0.06 WHEN 5 THEN 0.05 ELSE 0 END
        FROM movies m WHERE m.status = 'NOW_SHOWING' AND m.release_date < v_today
    )
    SELECT s.movie_id, m.release_date, s.run_start, s.run_end, s.hype, m.duration_minutes AS duration,
           (m.age_rating = 'T18') AS is_t18,
           EXISTS (SELECT 1 FROM movie_genres mg JOIN genres gn ON gn.id = mg.genre_id
                   WHERE mg.movie_id = s.movie_id AND gn.slug = 'kinh-di') AS is_horror,
           EXISTS (SELECT 1 FROM movie_genres mg JOIN genres gn ON gn.id = mg.genre_id
                   WHERE mg.movie_id = s.movie_id AND gn.slug IN ('hoat-hinh', 'gia-dinh')) AS is_family,
           EXISTS (SELECT 1 FROM movie_genres mg JOIN genres gn ON gn.id = mg.genre_id
                   WHERE mg.movie_id = s.movie_id AND gn.slug = 'tinh-cam') AS is_romance
    FROM src s JOIN movies m ON m.id = s.movie_id;

    -- 1. Showtime plan: every room x day x 4 target slots; one running movie drawn per slot
    CREATE TEMP TABLE tmp_plan (plan_id serial, day date, room_id bigint, room_type text, active_seats int,
                                sidx int, movie_id bigint, duration int, u1 float8, u2 float8,
                                start_time timestamptz, end_time timestamptz, fill numeric) ON COMMIT DROP;

    INSERT INTO tmp_plan (day, room_id, room_type, active_seats, sidx, u1, u2)
    SELECT d::date, r.id, r.room_type,
           (SELECT count(*) FROM physical_seats ps WHERE ps.room_id = r.id AND ps.is_active)::int,
           s.sidx, random(), random()
    FROM generate_series(v_today - v_days, v_today - 1, interval '1 day') d
    CROSS JOIN screening_rooms r
    CROSS JOIN (VALUES (0), (1), (2), (3)) s(sidx)
    ORDER BY r.id, d, s.sidx;

    -- Candidates per slot: running movies with the room's format (any running movie if none has it)
    CREATE TEMP TABLE tmp_cand ON COMMIT DROP AS
    WITH c AS (
        SELECT p.plan_id, p.day, mv.movie_id, mv.duration,
               0.5 + exp(-((p.day - mv.release_date) / 7.0) / 3.0) + mv.hype AS w,
               EXISTS (SELECT 1 FROM movie_formats mf WHERE mf.movie_id = mv.movie_id
                         AND mf.format = CASE p.room_type WHEN 'ROOM_IMAX' THEN 'IMAX'
                                                          WHEN 'ROOM_3D' THEN '3D' ELSE '2D' END) AS fmt_ok
        FROM tmp_plan p JOIN tmp_mv mv ON p.day BETWEEN mv.run_start AND mv.run_end
    )
    SELECT c.* FROM c
    WHERE c.fmt_ok OR NOT EXISTS (SELECT 1 FROM c c2 WHERE c2.plan_id = c.plan_id AND c2.fmt_ok);

    -- Weighted draw per slot, slots of a day visited in random order (so no slot gets a systematic bias);
    -- a movie already shown that day gets weight x0.1, so every running movie tends to get a showtime daily
    FOR rec IN SELECT plan_id, day FROM tmp_plan ORDER BY day, random() LOOP
        UPDATE tmp_plan p SET movie_id = x.movie_id, duration = x.duration
        FROM (
            SELECT c.movie_id, c.duration FROM tmp_cand c
            WHERE c.plan_id = rec.plan_id
            ORDER BY -ln(1 - random()) / (c.w * CASE WHEN EXISTS (
                         SELECT 1 FROM tmp_plan u WHERE u.day = rec.day AND u.movie_id = c.movie_id)
                     THEN 0.1 ELSE 1 END)
            LIMIT 1
        ) x
        WHERE p.plan_id = rec.plan_id;
    END LOOP;
    DELETE FROM tmp_plan WHERE movie_id IS NULL;

    -- 1b. Start times: shift after the previous showtime of the room + buffer; drop past closing (01:00)
    FOR rec IN SELECT * FROM tmp_plan ORDER BY room_id, day, sidx LOOP
        IF rec.room_id <> v_room THEN
            v_room := rec.room_id;
            v_prev_end := NULL;
        END IF;
        v_start := (rec.day + (ARRAY[time '10:00', time '14:00', time '18:30', time '21:30'])[rec.sidx + 1])
                   AT TIME ZONE v_tz;
        IF v_prev_end IS NOT NULL AND v_start < v_prev_end + v_buffer THEN
            v_start := to_timestamp(ceil(extract(epoch FROM v_prev_end + v_buffer) / 300) * 300);
        END IF;
        v_end := v_start + rec.duration * interval '1 minute';
        IF v_end + v_buffer > ((rec.day + 1) + time '01:00') AT TIME ZONE v_tz THEN
            DELETE FROM tmp_plan WHERE plan_id = rec.plan_id;
        ELSE
            UPDATE tmp_plan SET start_time = v_start, end_time = v_end WHERE plan_id = rec.plan_id;
            v_prev_end := v_end;
        END IF;
    END LOOP;

    -- 1c. Occupancy from the known rules (see header)
    UPDATE tmp_plan p SET fill = LEAST(1.00, GREATEST(0.03,
          (ARRAY[0.05, 0.16, 0.40, 0.30])[p.sidx + 1]
        + CASE WHEN extract(isodow FROM p.day) IN (5, 6, 7) THEN (ARRAY[0.25, 0.20, 0.10, 0.12])[p.sidx + 1] ELSE 0 END
        + CASE WHEN mv.is_horror  THEN (ARRAY[-0.10, -0.05, 0.03, 0.15])[p.sidx + 1] ELSE 0 END
        + CASE WHEN mv.is_family  THEN (ARRAY[0.15, 0.10, 0.00, -0.15])[p.sidx + 1] ELSE 0 END
        + CASE WHEN mv.is_romance THEN (ARRAY[0.00, 0.00, 0.06, 0.04])[p.sidx + 1] ELSE 0 END
        + CASE WHEN mv.is_t18     THEN (ARRAY[-0.08, -0.04, 0.00, 0.00])[p.sidx + 1] ELSE 0 END
        + 0.25 * exp(-((p.day - mv.release_date) / 7.0) / 3.0)
        + CASE WHEN p.room_type = 'ROOM_IMAX' THEN 0.10 ELSE 0 END
        + CASE WHEN EXISTS (SELECT 1 FROM tmp_cal c WHERE c.kind = 'PUBLIC_HOLIDAY'
                              AND p.day BETWEEN c.d_from AND c.d_to) THEN 0.15 ELSE 0 END
        + CASE WHEN mv.is_family AND EXISTS (SELECT 1 FROM tmp_cal c WHERE c.kind = 'SCHOOL_BREAK'
                              AND p.day BETWEEN c.d_from AND c.d_to) THEN 0.12 ELSE 0 END
        + COALESCE((SELECT sum(c.bonus) FROM tmp_cal c
                    WHERE c.kind = 'EVENT' AND p.day BETWEEN c.d_from AND c.d_to AND p.sidx = ANY (c.slots)
                      AND ((c.grp = 'HORROR' AND mv.is_horror) OR (c.grp = 'FAMILY' AND mv.is_family)
                           OR (c.grp = 'ROMANCE' AND mv.is_romance))), 0)
        + mv.hype
        + 0.06 * sqrt(-2 * ln(1 - p.u1)) * cos(2 * pi() * p.u2)))
    FROM tmp_mv mv
    WHERE mv.movie_id = p.movie_id;

    CREATE TEMP TABLE tmp_st (showtime_id bigint PRIMARY KEY, room_id bigint, start_time timestamptz,
                              base_price int, seat_target int) ON COMMIT DROP;

    WITH ins AS (
        INSERT INTO showtimes (movie_id, room_id, start_time, end_time, base_price, status, created_at, updated_at)
        SELECT p.movie_id, p.room_id, p.start_time, p.end_time,
               CASE p.room_type WHEN 'ROOM_IMAX' THEN 120000 WHEN 'ROOM_3D' THEN 110000 ELSE 90000 END,
               'COMPLETED', p.start_time - interval '7 days', p.start_time
        FROM tmp_plan p ORDER BY p.start_time, p.room_id
        RETURNING id, room_id, start_time, base_price
    )
    INSERT INTO tmp_st
    SELECT i.id, i.room_id, i.start_time, i.base_price,
           GREATEST(1, round(p.fill * p.active_seats))::int
    FROM ins i JOIN tmp_plan p ON p.room_id = i.room_id AND p.start_time = i.start_time;

    -- 2. Random distinct active seats per showtime
    CREATE TEMP TABLE tmp_tix ON COMMIT DROP AS
    SELECT x.showtime_id, x.seat_id, x.seat_code, x.r, 0::bigint AS grp
    FROM (
        SELECT st.showtime_id, st.seat_target, ps.id AS seat_id, ps.seat_code,
               row_number() OVER (PARTITION BY st.showtime_id ORDER BY random()) AS r
        FROM tmp_st st JOIN physical_seats ps ON ps.room_id = st.room_id AND ps.is_active
    ) x
    WHERE x.r <= x.seat_target;

    -- 3. Group consecutive tickets of a showtime into orders of 1-4 tickets
    CREATE TEMP TABLE tmp_grp (showtime_id bigint, seat_id bigint, grp bigint) ON COMMIT DROP;
    FOR rec IN SELECT showtime_id, seat_id FROM tmp_tix ORDER BY showtime_id, r LOOP
        IF rec.showtime_id <> cur_st THEN
            cur_st := rec.showtime_id;
            remaining := 0;
        END IF;
        IF remaining = 0 THEN
            g := g + 1;
            remaining := 1 + floor(random() * 4)::int;
        END IF;
        remaining := remaining - 1;
        INSERT INTO tmp_grp VALUES (rec.showtime_id, rec.seat_id, g);
    END LOOP;

    UPDATE tmp_tix t SET grp = tg.grp FROM tmp_grp tg WHERE tg.showtime_id = t.showtime_id AND tg.seat_id = t.seat_id;

    -- 4. Order drafts (all random decisions made once)
    CREATE TEMP TABLE tmp_orders ON COMMIT DROP AS
    WITH base AS (
        SELECT t.grp, t.showtime_id, st.start_time, st.base_price, count(*)::int AS n_tix
        FROM tmp_tix t JOIN tmp_st st ON st.showtime_id = t.showtime_id
        GROUP BY t.grp, t.showtime_id, st.start_time, st.base_price
    ),
    r1 AS (
        SELECT b.*, random() AS r_fnb, random() AS r_disc, random() AS r_user, random() AS r_time,
               (1 + floor(random() * 12))::int AS item_id, random() AS r_qty, random() AS r_cust
        FROM base b
    ),
    r2 AS (
        SELECT r1.*, fi.unit_price,
               ceil(59000.0 / fi.unit_price)::int AS qmin, floor(189000.0 / fi.unit_price)::int AS qmax
        FROM r1 JOIN fnb_items fi ON fi.id = r1.item_id
    ),
    r3 AS (
        SELECT r2.*,
               CASE WHEN r_fnb < 0.35 THEN qmin + floor(r_qty * (qmax - qmin + 1))::int ELSE 0 END AS fnb_qty
        FROM r2
    )
    SELECT grp, showtime_id, start_time, base_price, n_tix, item_id, fnb_qty,
           n_tix * base_price AS seat_subtotal,
           fnb_qty * unit_price AS fnb_subtotal,
           CASE WHEN r_disc < 0.10 THEN ((n_tix * base_price + fnb_qty * unit_price) / 10) ELSE 0 END AS discount_amount,
           CASE WHEN r_user < 0.70 THEN 4 + floor(r_cust * 7)::int END AS user_id,
           start_time - (interval '1 hour' * (1 + r_time * 47)) AS created_at
    FROM r3;

    INSERT INTO booking_orders (order_code, user_id, showtime_id, seat_subtotal, fnb_subtotal, discount_amount,
                                total_amount, status, guest_email, created_at, updated_at)
    SELECT 'HIST-' || o.grp, o.user_id, o.showtime_id, o.seat_subtotal, o.fnb_subtotal, o.discount_amount,
           o.seat_subtotal + o.fnb_subtotal - o.discount_amount, 'PAID',
           CASE WHEN o.user_id IS NULL THEN 'guest' || o.grp || '@example.com' END,
           o.created_at, o.created_at
    FROM tmp_orders o ORDER BY o.grp;

    -- 5. Tickets (global running number)
    INSERT INTO tickets (ticket_code, booking_order_id, showtime_id, seat_id, seat_code, unit_price,
                         qr_payload, hmac_signature, status, checked_in_at, gate_id, created_at)
    SELECT 'HST-' || lpad(row_number() OVER (ORDER BY t.showtime_id, t.r)::text, 8, '0'),
           bo.id, t.showtime_id, t.seat_id, t.seat_code, st.base_price,
           'HIST', 'HIST', 'CHECKED_IN',
           st.start_time - interval '10 minutes', 'GATE-1', o.created_at
    FROM tmp_tix t
    JOIN tmp_st st ON st.showtime_id = t.showtime_id
    JOIN tmp_orders o ON o.grp = t.grp
    JOIN booking_orders bo ON bo.order_code = 'HIST-' || t.grp;

    -- 6. F&B attached to orders (one line: item x quantity, total within 59k-189k)
    INSERT INTO fnb_orders (pos_receipt_code, booking_order_id, total_amount, payment_method,
                            fulfillment_status, created_at, user_id, discount_amount)
    SELECT 'HISTF-' || o.grp, bo.id, o.fnb_subtotal, 'INTEGRATED_ONLINE', 'FULFILLED', o.created_at, o.user_id, 0
    FROM tmp_orders o JOIN booking_orders bo ON bo.order_code = 'HIST-' || o.grp
    WHERE o.fnb_qty > 0 ORDER BY o.grp;

    INSERT INTO fnb_order_lines (fnb_order_id, fnb_item_id, quantity, subtotal_price)
    SELECT fo.id, o.item_id, o.fnb_qty, o.fnb_subtotal
    FROM tmp_orders o JOIN fnb_orders fo ON fo.pos_receipt_code = 'HISTF-' || o.grp
    WHERE o.fnb_qty > 0;

    -- 7. Standalone (counter) F&B: 3-8 per day
    CREATE TEMP TABLE tmp_sa ON COMMIT DROP AS
    WITH d AS (
        SELECT dd::date AS day, 3 + floor(random() * 6)::int AS cnt
        FROM generate_series((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - v_days,
                             (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 1, interval '1 day') dd
    ),
    e AS (
        SELECT d.day, random() AS r_time, (1 + floor(random() * 12))::int AS item_id, random() AS r_qty
        FROM d, generate_series(1, 8) k WHERE k <= d.cnt
    ),
    f AS (
        SELECT e.*, fi.unit_price, ceil(59000.0 / fi.unit_price)::int AS qmin, floor(189000.0 / fi.unit_price)::int AS qmax
        FROM e JOIN fnb_items fi ON fi.id = e.item_id
    )
    SELECT row_number() OVER (ORDER BY day, r_time) AS n, item_id,
           qmin + floor(r_qty * (qmax - qmin + 1))::int AS qty,
           unit_price,
           (day + time '10:00' + (r_time * interval '12 hours')) AT TIME ZONE 'Asia/Ho_Chi_Minh' AS created_at
    FROM f;

    INSERT INTO fnb_orders (pos_receipt_code, booking_order_id, total_amount, payment_method,
                            fulfillment_status, created_at, discount_amount)
    SELECT 'HISTS-' || n, NULL, qty * unit_price, 'CASH', 'FULFILLED', created_at, 0 FROM tmp_sa ORDER BY n;

    INSERT INTO fnb_order_lines (fnb_order_id, fnb_item_id, quantity, subtotal_price)
    SELECT fo.id, s.item_id, s.qty, s.qty * s.unit_price
    FROM tmp_sa s JOIN fnb_orders fo ON fo.pos_receipt_code = 'HISTS-' || s.n;

    RAISE NOTICE 'analytics-history: seeded % showtimes, % orders',
        (SELECT count(*) FROM tmp_st), (SELECT count(*) FROM tmp_orders);
END
$seed$;
