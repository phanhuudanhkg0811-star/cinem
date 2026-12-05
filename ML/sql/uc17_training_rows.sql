-- UC17 training snapshot: one row per completed showtime.
--
-- This query is intentionally read-only. It keeps ARCHIVED movies because the
-- history seed uses them as legitimate past observations; ARCHIVED filtering is
-- only appropriate for the customer-facing catalog and candidate generation.
-- All local calendar fields use the same Vietnam timezone as UC14/UC18.

WITH active_capacity AS (
    SELECT
        ps.room_id,
        COUNT(*)::bigint AS active_seats
    FROM physical_seats ps
    WHERE ps.is_active = TRUE
    GROUP BY ps.room_id
),
sold_tickets AS (
    SELECT
        t.showtime_id,
        COUNT(*)::bigint AS tickets_sold
    FROM tickets t
    JOIN booking_orders bo
      ON bo.id = t.booking_order_id
     AND bo.showtime_id = t.showtime_id
    WHERE bo.status = 'PAID'
      AND t.status IN ('ISSUED', 'CHECKED_IN')
    GROUP BY t.showtime_id
),
movie_genre_labels AS (
    SELECT
        mg.movie_id,
        STRING_AGG(DISTINCT g.slug, ',' ORDER BY g.slug) AS genre_slugs
    FROM movie_genres mg
    JOIN genres g ON g.id = mg.genre_id
    GROUP BY mg.movie_id
),
raw_rows AS (
    SELECT
        s.id AS showtime_id,
        s.movie_id,
        m.title AS movie_title,
        m.duration_minutes,
        m.release_date,
        m.age_rating,
        m.status AS movie_status,
        COALESCE(mgl.genre_slugs, '') AS genre_slugs,
        s.room_id,
        r.name AS room_name,
        r.room_type,
        CASE r.room_type
            WHEN 'ROOM_3D' THEN '3D'
            WHEN 'ROOM_IMAX' THEN 'IMAX'
            ELSE '2D'
        END AS format,
        ac.active_seats,
        s.start_time AS start_time_utc,
        s.end_time AS end_time_utc,
        s.start_time AT TIME ZONE 'Asia/Ho_Chi_Minh' AS start_time_local,
        s.end_time AT TIME ZONE 'Asia/Ho_Chi_Minh' AS end_time_local,
        s.base_price,
        COALESCE(st.tickets_sold, 0)::bigint AS tickets_sold
    FROM showtimes s
    JOIN movies m ON m.id = s.movie_id
    JOIN screening_rooms r ON r.id = s.room_id
    JOIN active_capacity ac ON ac.room_id = s.room_id
    LEFT JOIN sold_tickets st ON st.showtime_id = s.id
    LEFT JOIN movie_genre_labels mgl ON mgl.movie_id = s.movie_id
    WHERE s.status = 'COMPLETED'
      AND s.start_time < CURRENT_TIMESTAMP
      AND ac.active_seats > 0
)
SELECT
    rr.showtime_id,
    rr.movie_id,
    rr.movie_title,
    rr.duration_minutes,
    rr.release_date,
    rr.age_rating,
    rr.movie_status,
    rr.genre_slugs,
    rr.room_id,
    rr.room_name,
    rr.room_type,
    rr.format,
    rr.active_seats,
    rr.start_time_utc,
    rr.end_time_utc,
    rr.start_time_local,
    rr.end_time_local,
    rr.start_time_local::date AS show_date,
    rr.start_time_local::time AS start_clock,
    EXTRACT(ISODOW FROM rr.start_time_local)::int AS weekday_iso,
    (rr.start_time_local::date
        - (EXTRACT(ISODOW FROM rr.start_time_local)::int - 1)) AS week_start,
    (rr.start_time_local::date - rr.release_date) AS days_since_release,
    rr.base_price,
    rr.tickets_sold,
    ROUND(rr.tickets_sold::numeric / NULLIF(rr.active_seats, 0), 6)::double precision
        AS occupancy
FROM raw_rows rr
ORDER BY rr.start_time_local, rr.room_id, rr.showtime_id;
