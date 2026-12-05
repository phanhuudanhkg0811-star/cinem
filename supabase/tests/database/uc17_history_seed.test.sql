-- ====================================================================
-- UC17/UC18 history seed integrity (pgTAP)
-- Checks the data produced by supabase/seeds/analytics-history.sql follows the UC14 scheduling rules.
-- Passes trivially on a database without the history seed.
-- ====================================================================

BEGIN;
SELECT plan(7);

CREATE TEMP TABLE t_hist ON COMMIT DROP AS
SELECT s.id, s.movie_id, s.room_id, s.start_time, s.end_time,
       (s.start_time AT TIME ZONE 'Asia/Ho_Chi_Minh') AS local_start
FROM showtimes s
WHERE s.status = 'COMPLETED'
  AND EXISTS (SELECT 1 FROM booking_orders bo WHERE bo.showtime_id = s.id AND bo.order_code LIKE 'HIST-%');

SELECT is(
    (SELECT count(*) FROM t_hist h JOIN movies m ON m.id = h.movie_id WHERE h.local_start::date < m.release_date),
    0::bigint,
    'No history showtime starts before its movie release date');

SELECT is(
    (SELECT count(*) FROM t_hist a JOIN t_hist b
        ON a.room_id = b.room_id AND a.id < b.id
       AND a.start_time < b.end_time + interval '15 minutes'
       AND b.start_time < a.end_time + interval '15 minutes'),
    0::bigint,
    'No two history showtimes in the same room overlap, 15-minute buffer included');

SELECT is(
    (SELECT count(*) FROM t_hist h
      WHERE h.end_time + interval '15 minutes' > ((h.local_start::date + 1) + time '01:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'),
    0::bigint,
    'Every history showtime ends (plus buffer) before the 01:00 closing time');

SELECT is(
    (SELECT count(*) FROM (
        SELECT h.id FROM t_hist h
        JOIN tickets t ON t.showtime_id = h.id
        GROUP BY h.id, h.room_id
        HAVING count(*) > (SELECT count(*) FROM physical_seats ps
                            WHERE ps.room_id = h.room_id AND ps.is_active)) x),
    0::bigint,
    'No history showtime sells more tickets than the room has active seats');

SELECT is(
    (SELECT count(*) FROM t_hist h WHERE h.local_start::date >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date),
    0::bigint,
    'History showtimes are all in the past');

SELECT is(
    (SELECT count(*) FROM movies WHERE id BETWEEN 9001 AND 9010 AND status <> 'ARCHIVED'),
    0::bigint,
    'Seeded history movies 9001-9010 are ARCHIVED (hidden from customers)');

SELECT ok(
    COALESCE((SELECT min(n) FROM (SELECT count(DISTINCT h.movie_id) AS n FROM t_hist h GROUP BY h.local_start::date) d), 2) >= 2,
    'Every history day shows at least two different movies');

SELECT * FROM finish();
ROLLBACK;
