-- UC17 P3 test fixtures.
-- Safety: insert/update by dedicated IDs only. No TRUNCATE, DELETE, DROP, or reset.
-- The historical analytics data used by UC17 remains simulated data.

BEGIN;

-- Case: room moved to maintenance before Apply.
INSERT INTO screening_rooms (id, name, room_type, total_seats, status)
VALUES (9901, 'UC17 Fixture Maintenance', 'ROOM_2D', 12, 'MAINTENANCE')
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    room_type = EXCLUDED.room_type,
    total_seats = EXCLUDED.total_seats,
    status = EXCLUDED.status,
    updated_at = NOW();

-- Case support: active IMAX room for a compatible proposal and Apply conflict.
INSERT INTO screening_rooms (id, name, room_type, total_seats, status)
VALUES (9902, 'UC17 Fixture IMAX', 'ROOM_IMAX', 12, 'ACTIVE')
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    room_type = EXCLUDED.room_type,
    total_seats = EXCLUDED.total_seats,
    status = EXCLUDED.status,
    updated_at = NOW();

INSERT INTO physical_seats (id, room_id, seat_row, seat_column, seat_code, seat_type, is_active)
SELECT
    9901000 + seat_no,
    9901,
    CHR(65 + ((seat_no - 1) / 4)),
    ((seat_no - 1) % 4) + 1,
    CHR(65 + ((seat_no - 1) / 4)) || LPAD((((seat_no - 1) % 4) + 1)::text, 2, '0'),
    'STANDARD',
    TRUE
FROM generate_series(1, 12) AS seats(seat_no)
ON CONFLICT (id) DO UPDATE SET
    room_id = EXCLUDED.room_id,
    seat_row = EXCLUDED.seat_row,
    seat_column = EXCLUDED.seat_column,
    seat_code = EXCLUDED.seat_code,
    seat_type = EXCLUDED.seat_type,
    is_active = EXCLUDED.is_active;

INSERT INTO physical_seats (id, room_id, seat_row, seat_column, seat_code, seat_type, is_active)
SELECT
    9902000 + seat_no,
    9902,
    CHR(65 + ((seat_no - 1) / 4)),
    ((seat_no - 1) % 4) + 1,
    CHR(65 + ((seat_no - 1) / 4)) || LPAD((((seat_no - 1) % 4) + 1)::text, 2, '0'),
    'STANDARD',
    TRUE
FROM generate_series(1, 12) AS seats(seat_no)
ON CONFLICT (id) DO UPDATE SET
    room_id = EXCLUDED.room_id,
    seat_row = EXCLUDED.seat_row,
    seat_column = EXCLUDED.seat_column,
    seat_code = EXCLUDED.seat_code,
    seat_type = EXCLUDED.seat_type,
    is_active = EXCLUDED.is_active;

-- Case: locked showtime must not be proposed or resent by Apply.
-- Movie 1 (Dune) is compatible with the IMAX fixture room.
INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
VALUES (
    99001,
    1,
    9902,
    TIMESTAMP '2026-12-22 10:00:00' AT TIME ZONE 'Asia/Ho_Chi_Minh',
    (TIMESTAMP '2026-12-22 10:00:00' AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '166 minutes',
    120000,
    'SCHEDULED'
)
ON CONFLICT (id) DO UPDATE SET
    movie_id = EXCLUDED.movie_id,
    room_id = EXCLUDED.room_id,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    base_price = EXCLUDED.base_price,
    status = EXCLUDED.status,
    updated_at = NOW();

-- Case: another manager/admin occupies the slot before Apply.
INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
VALUES (
    99002,
    1,
    9902,
    TIMESTAMP '2026-12-23 18:30:00' AT TIME ZONE 'Asia/Ho_Chi_Minh',
    (TIMESTAMP '2026-12-23 18:30:00' AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '166 minutes',
    120000,
    'SCHEDULED'
)
ON CONFLICT (id) DO UPDATE SET
    movie_id = EXCLUDED.movie_id,
    room_id = EXCLUDED.room_id,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    base_price = EXCLUDED.base_price,
    status = EXCLUDED.status,
    updated_at = NOW();

-- Case definition: movie 2 (2D) against room 9902 (ROOM_IMAX) is the
-- incompatible-format fixture. It is intentionally not inserted as a showtime.

COMMIT;
