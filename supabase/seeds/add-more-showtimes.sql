DO $$
DECLARE
    room2_id BIGINT;
    r TEXT;
    c INT;
    stype TEXT;
    scode TEXT;
BEGIN
    SELECT id INTO room2_id FROM screening_rooms WHERE name LIKE '%02%' LIMIT 1;
    IF room2_id IS NOT NULL THEN
        FOREACH r IN ARRAY ARRAY['A', 'B', 'C'] LOOP
            FOR c IN 1..10 LOOP
                scode := r || LPAD(c::text, 2, '0');
                IF r = 'A' THEN stype := 'STANDARD';
                ELSIF r = 'B' THEN stype := 'STANDARD';
                ELSE stype := 'VIP';
                END IF;
                INSERT INTO physical_seats (room_id, seat_row, seat_column, seat_code, seat_type, is_active)
                VALUES (room2_id, r, c, scode, stype, TRUE)
                ON CONFLICT (room_id, seat_row, seat_column) DO NOTHING;
            END LOOP;
        END LOOP;
    END IF;
END $$;

INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
VALUES 
    (2, 2, 2, CURRENT_DATE + TIME '19:00:00', CURRENT_DATE + TIME '21:00:00', 90000, 'OPEN_BOOKING'),
    (3, 1, 1, CURRENT_DATE + TIME '21:30:00', CURRENT_DATE + TIME '24:00:00', 120000, 'OPEN_BOOKING'),
    (4, 3, 1, CURRENT_DATE + INTERVAL '1 day' + TIME '18:00:00', CURRENT_DATE + INTERVAL '1 day' + TIME '20:30:00', 120000, 'OPEN_BOOKING')
ON CONFLICT (id) DO NOTHING;

