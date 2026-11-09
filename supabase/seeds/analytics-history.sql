-- Analytics history seed (UC18 dashboard, reused by UC17 heatmap).
-- 56 days of past COMPLETED showtimes (Asia/Ho_Chi_Minh), PAID orders, CHECKED_IN tickets,
-- attached F&B orders and standalone (counter) F&B orders.
-- Idempotent: exits immediately if any order with code 'HIST-%' already exists.
-- Reproducible: setseed(0.42).
-- Cleanup (return a demo DB to real-only numbers). Seeded showtimes have no marker of their own:
-- they are the ones whose orders are all 'HIST-%'. Tickets/F&B lines cascade from their parents;
-- showtimes are RESTRICTed, so delete them last. Run in one transaction:
--   BEGIN;
--   CREATE TEMP TABLE hist_st ON COMMIT DROP AS
--     SELECT DISTINCT showtime_id AS id FROM booking_orders WHERE order_code LIKE 'HIST-%'
--     EXCEPT SELECT showtime_id FROM booking_orders WHERE order_code NOT LIKE 'HIST-%';
--   DELETE FROM fnb_orders WHERE pos_receipt_code LIKE 'HISTF-%' OR pos_receipt_code LIKE 'HISTS-%';
--   DELETE FROM tickets WHERE ticket_code LIKE 'HST-%';
--   DELETE FROM booking_orders WHERE order_code LIKE 'HIST-%';
--   DELETE FROM showtimes WHERE id IN (SELECT id FROM hist_st) AND status = 'COMPLETED';
--   COMMIT;
DO $seed$
DECLARE
    rec record;
    cur_st bigint := -1;
    g bigint := 0;
    remaining int := 0;
BEGIN
    IF EXISTS (SELECT 1 FROM booking_orders WHERE order_code LIKE 'HIST-%') THEN
        RAISE NOTICE 'analytics-history: HIST- data already present, skipping';
        RETURN;
    END IF;

    PERFORM setseed(0.42);

    -- 1. Showtime plan: every room x day x 4 slots; movies rotate among NOW_SHOWING movies with matching format
    CREATE TEMP TABLE tmp_plan ON COMMIT DROP AS
    WITH days AS (
        SELECT d::date AS day, (d::date - ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 56)) AS didx
        FROM generate_series((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 56,
                             (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 1, interval '1 day') d
    ),
    slots(sidx, t, base_fill) AS (
        VALUES (0, time '10:00', 0.20), (1, time '14:00', 0.40), (2, time '18:30', 0.75), (3, time '21:30', 0.55)
    ),
    rooms AS (
        SELECT r.id AS room_id, r.room_type,
               CASE r.room_type WHEN 'ROOM_IMAX' THEN 'IMAX' WHEN 'ROOM_3D' THEN '3D' ELSE '2D' END AS fmt,
               (SELECT count(*) FROM physical_seats ps WHERE ps.room_id = r.id AND ps.is_active) AS active_seats
        FROM screening_rooms r
    ),
    room_movies AS (
        SELECT rm.room_id,
               COALESCE(
                   (SELECT array_agg(m.id ORDER BY m.id) FROM movies m
                     WHERE m.status = 'NOW_SHOWING'
                       AND EXISTS (SELECT 1 FROM movie_formats mf WHERE mf.movie_id = m.id AND mf.format = rm.fmt)),
                   (SELECT array_agg(m.id ORDER BY m.id) FROM movies m WHERE m.status = 'NOW_SHOWING')
               ) AS movie_ids
        FROM rooms rm
    )
    SELECT dd.day, rm.room_id, rm.room_type, rm.active_seats, s.sidx,
           mv.movie_ids[1 + ((dd.didx * 4 + s.sidx) % array_length(mv.movie_ids, 1))] AS movie_id,
           ((dd.day + s.t) AT TIME ZONE 'Asia/Ho_Chi_Minh') AS start_time,
           LEAST(0.97, GREATEST(0.05,
               s.base_fill
               + CASE WHEN extract(isodow FROM dd.day) IN (5, 6, 7) THEN 0.15 ELSE 0 END
               + CASE WHEN rm.room_type = 'ROOM_IMAX' THEN 0.10 ELSE 0 END
               + (random() * 0.16 - 0.08))) AS fill
    FROM days dd
    CROSS JOIN slots s
    CROSS JOIN rooms rm
    JOIN room_movies mv ON mv.room_id = rm.room_id
    ORDER BY dd.day, rm.room_id, s.sidx;

    CREATE TEMP TABLE tmp_st (showtime_id bigint PRIMARY KEY, room_id bigint, start_time timestamptz,
                              base_price int, seat_target int) ON COMMIT DROP;

    WITH ins AS (
        INSERT INTO showtimes (movie_id, room_id, start_time, end_time, base_price, status, created_at, updated_at)
        SELECT p.movie_id, p.room_id, p.start_time,
               p.start_time + (m.duration_minutes * interval '1 minute'),
               CASE p.room_type WHEN 'ROOM_IMAX' THEN 120000 WHEN 'ROOM_3D' THEN 110000 ELSE 90000 END,
               'COMPLETED', p.start_time - interval '7 days', p.start_time
        FROM tmp_plan p JOIN movies m ON m.id = p.movie_id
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
        FROM generate_series((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 56,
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
