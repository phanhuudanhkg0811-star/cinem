-- ====================================================================
-- CINEM CINEMA SYSTEM - MASTER DEMO & SEED DATA (FULL CATALOG & FEATURES)
-- Seed Script: supabase/seeds/demo-data.sql
-- Description: Complete seed data for local testing, frontend catalog,
--              booking flows, distributed seat locking, and POS concessions.
-- ====================================================================

SET client_encoding = 'UTF8';
SET TIME ZONE 'Asia/Ho_Chi_Minh';

-- Ensure required PostgreSQL extensions and search functions exist
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION immutable_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$ SELECT public.unaccent('public.unaccent', $1) $$;


-- --------------------------------------------------------------------
-- 0. CLEAN RESET (TRUNCATE ALL EXISTING DATA SAFELY)
-- --------------------------------------------------------------------
TRUNCATE TABLE 
    tickets,
    payment_transactions,
    fnb_order_lines,
    fnb_orders,
    booking_orders,
    showtimes,
    physical_seats,
    screening_rooms,
    movie_genres,
    movie_reviews,
    review_ai_summaries,
    movies,
    genres,
    fnb_items,
    landing_hero_slides,
    coupon_redemptions,
    coupons,
    pricing_rules,
    loyalty_transactions,
    loyalty_accounts,
    chat_messages,
    chat_sessions,
    knowledge_embeddings,
    knowledge_documents,
    audit_logs,
    refresh_tokens,
    users
RESTART IDENTITY CASCADE;

-- --------------------------------------------------------------------
-- 1. USERS & IDENTITY (IdentityAccess)
-- Default password: password123 (BCrypt hash)
-- --------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, full_name, phone_number, role, status, auth_provider) VALUES
    (1, 'admin@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'System Administrator', '0901234567', 'ROLE_ADMIN', 'ACTIVE', 'LOCAL'),
    (2, 'manager@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Quản Lý Cụm Rạp Cinem', '0902345678', 'ROLE_STAFF', 'ACTIVE', 'LOCAL'),
    (3, 'staff@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Nhân Viên Soát Vé & Quầy', '0903456789', 'ROLE_STAFF', 'ACTIVE', 'LOCAL'),
    (4, 'customer@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Phan Hữu Danh (Gold Member)', '0909876543', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (5, 'customer2@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Nguyễn Thị Mai', '0918765432', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (6, 'baoanh@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Trần Bảo Anh', '0906789012', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (7, 'quochuy@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Võ Quốc Huy', '0907890123', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (8, 'minhtriet@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Đặng Minh Triết', '0908901234', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (9, 'giabao@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Hoàng Gia Bảo', '0909012345', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (10, 'thutrang@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Lê Thu Trang', '0901122334', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL');

SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- --------------------------------------------------------------------
-- 2. LOYALTY ACCOUNTS (CustomerEngagement)
-- --------------------------------------------------------------------
INSERT INTO loyalty_accounts (user_id, current_points, membership_tier) VALUES
    (4, 250, 'GOLD'),
    (5, 60, 'SILVER');

-- --------------------------------------------------------------------
-- 3. GENRES (TheaterCatalog)
-- --------------------------------------------------------------------
INSERT INTO genres (id, name, slug) VALUES
    (1, 'Hành Động', 'hanh-dong'),
    (2, 'Khoa Học Viễn Tưởng', 'khoa-hoc-vien-tuong'),
    (3, 'Hoạt Hình', 'hoat-hinh'),
    (4, 'Kinh Dị', 'kinh-di'),
    (5, 'Tình Cảm', 'tinh-cam'),
    (6, 'Hài Hước', 'hai-huoc'),
    (7, 'Tâm Lý', 'tam-ly'),
    (8, 'Phiêu Lưu', 'phieu-luu'),
    (9, 'Trinh Thám', 'trinh-tham'),
    (10, 'Gia Đình', 'gia-dinh');

SELECT setval('genres_id_seq', (SELECT MAX(id) FROM genres));

-- --------------------------------------------------------------------
-- 4. MOVIES (Full Movie Detail Catalog)
-- --------------------------------------------------------------------
INSERT INTO movies (id, title, synopsis, duration_minutes, release_date, age_rating, poster_url, trailer_url, status) VALUES
    (
        1,
        'Dune: Hành Tinh Cát - Phần Hai',
        'Paul Atreides hợp tác cùng Chani và người Fremen trên hành trình báo thù những kẻ đã hủy diệt gia đình anh. Đứng trước sự giằng xé giữa tình yêu định mệnh và tương lai của vũ trụ, Paul buộc phải đưa ra quyết định ngăn chặn viễn cảnh tận thế khốc liệt mà chỉ mình anh có thể thấy trước.',
        166,
        CURRENT_DATE - INTERVAL '15 days',
        'T16',
        'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800',
        'https://www.youtube.com/watch?v=Way9Dexny3w',
        'NOW_SHOWING'
    ),
    (
        2,
        'Thám Tử Conan: Ngôi Sao 5 Cánh 1 Triệu Đô',
        'Một thông báo từ Kaito Kid gửi đến nhà tài phiệt Onoe ở Hakodate, Hokkaido với mục tiêu là thanh kiếm Nhật Bản cổ. Cuộc so tài suy luận và hành động nảy lửa giữa Conan, siêu trộm Kaito Kid và thám tử miền Tây Hattori Heiji chính thức bùng nổ.',
        110,
        CURRENT_DATE - INTERVAL '10 days',
        'K',
        'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800',
        'https://www.youtube.com/watch?v=kR2w5eMhK8g',
        'NOW_SHOWING'
    ),
    (
        3,
        'Mai',
        'Mai là người phụ nữ làm nghề mát-xa trị liệu chịu nhiều tổn thương và định kiến xã hội. Cuộc sống của cô bước sang trang mới khi gặp Dương - chàng nhạc công đào hoa kém tuổi sống cùng chung cư. Cả hai cùng vượt qua mặc cảm để tìm kiếm hạnh phúc đích thực.',
        131,
        CURRENT_DATE - INTERVAL '8 days',
        'T18',
        'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=800',
        'https://www.youtube.com/watch?v=8ZpZ2q6U04w',
        'NOW_SHOWING'
    ),
    (
        4,
        'Quật Mộ Trùng Ma (Exhuma)',
        'Hai pháp sư trừ tà trẻ tuổi cùng một thầy phong thủy địa lý hàng đầu và một chuyên gia tang lễ bắt tay khai quật một ngôi mộ bí ẩn tại vùng núi hẻo lánh nhằm cứu nguy cho gia tộc giàu có, vô tình đánh thức một thực thể tà ác nghìn năm tuổi.',
        134,
        CURRENT_DATE - INTERVAL '5 days',
        'T18',
        'https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=800',
        'https://www.youtube.com/watch?v=E3hT_i9n_O8',
        'NOW_SHOWING'
    ),
    (
        5,
        'Kung Fu Panda 4',
        'Gấu Po được định mệnh lựa chọn trở thành Thủ lĩnh Tinh thần của Thung lũng Bình Yên. Po phải nhanh chóng tìm kiếm người kế vị Thần Long Đại Hiệp mới và đối đầu với mụ phù thủy phản diện Tắc Kè Hoa có khả năng biến hình nguy hiểm.',
        94,
        CURRENT_DATE - INTERVAL '2 days',
        'P',
        'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800',
        'https://www.youtube.com/watch?v=_inKs4eeHiI',
        'NOW_SHOWING'
    ),
    (
        6,
        'Spider-Man: Beyond the Spider-Verse',
        'Chương kết bùng nổ của bộ ba phim Người Nhện đa vũ trụ từng đoạt giải Oscar. Miles Morales bị giam cầm tại Earth-42 đối đầu với chính bản thể Prowler của mình, trong khi Gwen Stacy cùng liên minh Người Nhện vượt không gian để giải cứu bạn thân.',
        140,
        CURRENT_DATE + INTERVAL '14 days',
        'P',
        'https://images.unsplash.com/photo-1635805737707-575885ab0820?q=80&w=800',
        'https://www.youtube.com/watch?v=cqGjhVJWtEg',
        'COMING_SOON'
    ),
    (
        7,
        'Godzilla x Kong: Đế Chế Mới',
        'Một thế lực tàn bạo trỗi dậy từ lòng Trái Đất rỗng đe dọa sự sống còn của thế giới Titan và loài người. Hai quái thú hùng mạnh Kong và Godzilla phải bỏ qua hiềm khích đối đầu để cùng kề vai tác chiến bảo vệ sự cân bằng của hành tinh.',
        115,
        CURRENT_DATE + INTERVAL '21 days',
        'T13',
        'https://images.unsplash.com/photo-1563089145-599997674d42?q=80&w=800',
        'https://www.youtube.com/watch?v=lV1OOlGwExg',
        'COMING_SOON'
    ),
    (
        8,
        'Lật Mặt 7: Một Điều Ước',
        'Câu chuyện cảm động về tình mẫu tử của người mẹ 73 tuổi cùng năm người con đã trưởng thành. Bi kịch gia đình xảy đến khi bà bị tai nạn, đặt ra bài toán trăn trở về chữ hiếu giữa cuộc sống mưu sinh bộn bề nơi đô thị.',
        138,
        CURRENT_DATE + INTERVAL '30 days',
        'K',
        'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=800',
        'https://www.youtube.com/watch?v=73_1biulkYk',
        'COMING_SOON'
    );

SELECT setval('movies_id_seq', (SELECT MAX(id) FROM movies));

-- --------------------------------------------------------------------
-- 5. MOVIE - GENRE MAPPINGS
-- --------------------------------------------------------------------
INSERT INTO movie_genres (movie_id, genre_id) VALUES
    (1, 1), (1, 2), (1, 8), -- Dune: Hành Động, Khoa Học Viễn Tưởng, Phiêu Lưu
    (2, 3), (2, 9), (2, 8), -- Conan: Hoạt Hình, Trinh Thám, Phiêu Lưu
    (3, 5), (3, 7),         -- Mai: Tình Cảm, Tâm Lý
    (4, 4), (4, 9),         -- Quật Mộ Trùng Ma: Kinh Dị, Trinh Thám
    (5, 3), (5, 6), (5, 1), -- Kung Fu Panda 4: Hoạt Hình, Hài Hước, Hành Động
    (6, 3), (6, 1), (6, 2), -- Spider-Man: Hoạt Hình, Hành Động, Khoa Học Viễn Tưởng
    (7, 1), (7, 2), (7, 8), -- Godzilla x Kong: Hành Động, Khoa Học Viễn Tưởng, Phiêu Lưu
    (8, 10), (8, 7);        -- Lật Mặt 7: Gia Đình, Tâm Lý

-- --------------------------------------------------------------------
-- 6. MOVIE REVIEWS & AI SUMMARIES (TheaterCatalog & CustomerEngagement)
-- --------------------------------------------------------------------
INSERT INTO review_ai_summaries (movie_id, summary_text, pros_cons_json, total_analyzed_reviews) VALUES
    (
        1,
        'Dune: Phần Hai nhận được phản hồi bùng nổ với 96% đánh giá tích cực. Khán giả ca ngợi hiệu ứng kỹ xảo hình ảnh hùng vĩ, âm thanh vòm đỉnh cao và cốt truyện triết lý sâu sắc.',
        '{"pros": ["Kỹ xảo IMAX choáng ngợp", "Âm nhạc xuất sắc", "Diễn xuất đỉnh cao"], "cons": ["Thời lượng 166 phút khá dài"]}'::jsonb,
        2
    ),
    (
        2,
        'Phim được cộng đồng người hâm mộ anime đánh giá cao về nhịp độ nhanh, hình ảnh rực rỡ và các pha hành động nghẹt thở tại Hakodate.',
        '{"pros": ["Màn tương tác thú vị giữa Conan, Kid và Heiji", "Đồ họa đẹp mắt"], "cons": ["Phần suy luận vụ án hơi nhanh"]}'::jsonb,
        1
    );

-- --------------------------------------------------------------------
-- 7. SCREENING ROOMS & PHYSICAL SEATS (TheaterCatalog)
-- --------------------------------------------------------------------
INSERT INTO screening_rooms (id, name, room_type, total_seats, status) VALUES
    (1, 'Phòng Chiếu 01 (IMAX)', 'ROOM_IMAX', 40, 'ACTIVE'),
    (2, 'Phòng Chiếu 02 (Standard 2D)', 'ROOM_2D', 30, 'ACTIVE'),
    (3, 'Phòng Chiếu 03 (Gold Class 3D)', 'ROOM_3D', 24, 'ACTIVE');

SELECT setval('screening_rooms_id_seq', (SELECT MAX(id) FROM screening_rooms));

-- Room 1: 40 seats (A, B Standard; C VIP; D Sweetbox)
DO $$
DECLARE
    r TEXT;
    c INT;
    stype TEXT;
    scode TEXT;
BEGIN
    FOREACH r IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
        FOR c IN 1..10 LOOP
            scode := r || LPAD(c::text, 2, '0');
            IF r IN ('A', 'B') THEN
                stype := 'STANDARD';
            ELSIF r = 'C' THEN
                stype := 'VIP';
            ELSE
                stype := 'SWEETBOX';
            END IF;
            
            INSERT INTO physical_seats (room_id, seat_row, seat_column, seat_code, seat_type, is_active)
            VALUES (1, r, c, scode, stype, TRUE);
        END LOOP;
    END LOOP;
END $$;

-- Room 2: 30 seats (A, B Standard; C VIP)
DO $$
DECLARE
    r TEXT;
    c INT;
    stype TEXT;
    scode TEXT;
BEGIN
    FOREACH r IN ARRAY ARRAY['A', 'B', 'C'] LOOP
        FOR c IN 1..10 LOOP
            scode := r || LPAD(c::text, 2, '0');
            IF r IN ('A', 'B') THEN
                stype := 'STANDARD';
            ELSE
                stype := 'VIP';
            END IF;
            
            INSERT INTO physical_seats (room_id, seat_row, seat_column, seat_code, seat_type, is_active)
            VALUES (2, r, c, scode, stype, TRUE);
        END LOOP;
    END LOOP;
END $$;

-- Room 3: 24 seats (A, B VIP; C Sweetbox)
DO $$
DECLARE
    r TEXT;
    c INT;
    stype TEXT;
    scode TEXT;
BEGIN
    FOREACH r IN ARRAY ARRAY['A', 'B', 'C'] LOOP
        FOR c IN 1..8 LOOP
            scode := r || LPAD(c::text, 2, '0');
            IF r IN ('A', 'B') THEN
                stype := 'VIP';
            ELSE
                stype := 'SWEETBOX';
            END IF;
            
            INSERT INTO physical_seats (room_id, seat_row, seat_column, seat_code, seat_type, is_active)
            VALUES (3, r, c, scode, stype, TRUE);
        END LOOP;
    END LOOP;
END $$;

-- --------------------------------------------------------------------
-- 8. SHOWTIMES (TheaterCatalog)
-- Dynamic demo showtimes relative to NOW() (Asia/Ho_Chi_Minh):
--   - Immediate / Today slots: +15m (ready for UC15 check-in demo), +1h, +1h30, +3h15, +3h30, +4h
--   - Next 6 days (+1..+6 days): 10 non-overlapping showtimes/day across all 3 rooms & 5 NOW_SHOWING movies
-- --------------------------------------------------------------------
DO $$
DECLARE
    -- Round current time up to the next 15-minute mark for clean demo times
    base_slot TIMESTAMPTZ := date_trunc('hour', NOW())
        + INTERVAL '15 minutes' * CEIL(EXTRACT(MINUTE FROM NOW()) / 15.0);
    vn_today DATE := (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE;
    d INT;
    target_date DATE;
    next_id BIGINT := 7;
    m_dur INT;
    slot_start TIMESTAMPTZ;
    m1 INT;
    m2 INT;
    m3 INT;
    m4 INT;
BEGIN
    -- ---- Live / Today relative showtimes (IDs 1..6 preserved for demo bookings/tickets) ----
    -- ID 1: Dune (IMAX, Room 1) -> +15m (usable for both booking & immediate UC15 QR check-in demo)
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 1;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (1, 1, 1, base_slot + INTERVAL '15 minutes', base_slot + INTERVAL '15 minutes' + make_interval(mins => m_dur), 120000, 'OPEN_BOOKING');

    -- ID 2: Conan (2D, Room 2) -> +1 hour after seed
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 2;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (2, 2, 2, base_slot + INTERVAL '1 hour', base_slot + INTERVAL '1 hour' + make_interval(mins => m_dur), 90000, 'OPEN_BOOKING');

    -- ID 3: Exhuma (3D, Room 3) -> +1 hour 30 minutes after seed
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 4;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (3, 4, 3, base_slot + INTERVAL '1 hour 30 minutes', base_slot + INTERVAL '1 hour 30 minutes' + make_interval(mins => m_dur), 110000, 'OPEN_BOOKING');

    -- ID 4: Dune (IMAX, Room 1) -> +3 hours 30 minutes after seed (29m cleaning buffer after ID 1)
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 1;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (4, 1, 1, base_slot + INTERVAL '3 hours 30 minutes', base_slot + INTERVAL '3 hours 30 minutes' + make_interval(mins => m_dur), 120000, 'OPEN_BOOKING');

    -- ID 5: Mai (3D, Room 3) -> +4 hours after seed (16m cleaning buffer after ID 3)
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 3;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (5, 3, 3, base_slot + INTERVAL '4 hours', base_slot + INTERVAL '4 hours' + make_interval(mins => m_dur), 110000, 'OPEN_BOOKING');

    -- ID 6: Kung Fu Panda 4 (2D, Room 2) -> +3 hours 15 minutes after seed (25m buffer after ID 2; matches Room 2 ticket demo)
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 5;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (6, 5, 2, base_slot + INTERVAL '3 hours 15 minutes', base_slot + INTERVAL '3 hours 15 minutes' + make_interval(mins => m_dur), 90000, 'OPEN_BOOKING');

    -- ---- Next 6 days (+1 to +6 days from Vietnam today) ----
    FOR d IN 1..6 LOOP
        target_date := vn_today + d;

        -- Rotate movie pairings per day so every NOW_SHOWING movie has rich daily showtimes
        m1 := ((d - 1) % 5) + 1;
        m2 := (d % 5) + 1;
        m3 := ((d + 1) % 5) + 1;
        m4 := ((d + 2) % 5) + 1;

        -- Room 1 (IMAX, 120000): 10:00, 14:00, 19:30 (Asia/Ho_Chi_Minh)
        FOREACH slot_start IN ARRAY ARRAY[
            (target_date + TIME '10:00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
            (target_date + TIME '14:00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
            (target_date + TIME '19:30:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
        ] LOOP
            IF EXTRACT(HOUR FROM slot_start AT TIME ZONE 'Asia/Ho_Chi_Minh') = 10 THEN
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = 1;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, 1, 1, slot_start, slot_start + make_interval(mins => m_dur), 120000, 'OPEN_BOOKING');
            ELSIF EXTRACT(HOUR FROM slot_start AT TIME ZONE 'Asia/Ho_Chi_Minh') = 14 THEN
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = m1;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, m1, 1, slot_start, slot_start + make_interval(mins => m_dur), 120000, 'OPEN_BOOKING');
            ELSE
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = 1;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, 1, 1, slot_start, slot_start + make_interval(mins => m_dur), 120000, 'OPEN_BOOKING');
            END IF;
            next_id := next_id + 1;
        END LOOP;

        -- Room 2 (2D, 90000): 09:30, 12:30, 16:00, 20:15 (Asia/Ho_Chi_Minh)
        FOREACH slot_start IN ARRAY ARRAY[
            (target_date + TIME '09:30:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
            (target_date + TIME '12:30:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
            (target_date + TIME '16:00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
            (target_date + TIME '20:15:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
        ] LOOP
            IF EXTRACT(HOUR FROM slot_start AT TIME ZONE 'Asia/Ho_Chi_Minh') = 9 THEN
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = 2;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, 2, 2, slot_start, slot_start + make_interval(mins => m_dur), 90000, 'OPEN_BOOKING');
            ELSIF EXTRACT(HOUR FROM slot_start AT TIME ZONE 'Asia/Ho_Chi_Minh') = 12 THEN
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = 5;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, 5, 2, slot_start, slot_start + make_interval(mins => m_dur), 90000, 'OPEN_BOOKING');
            ELSIF EXTRACT(HOUR FROM slot_start AT TIME ZONE 'Asia/Ho_Chi_Minh') = 16 THEN
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = 3;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, 3, 2, slot_start, slot_start + make_interval(mins => m_dur), 90000, 'OPEN_BOOKING');
            ELSE
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = m2;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, m2, 2, slot_start, slot_start + make_interval(mins => m_dur), 90000, 'OPEN_BOOKING');
            END IF;
            next_id := next_id + 1;
        END LOOP;

        -- Room 3 (3D, 110000): 11:00, 15:00, 18:45 (Asia/Ho_Chi_Minh)
        FOREACH slot_start IN ARRAY ARRAY[
            (target_date + TIME '11:00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
            (target_date + TIME '15:00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
            (target_date + TIME '18:45:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
        ] LOOP
            IF EXTRACT(HOUR FROM slot_start AT TIME ZONE 'Asia/Ho_Chi_Minh') = 11 THEN
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = 4;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, 4, 3, slot_start, slot_start + make_interval(mins => m_dur), 110000, 'OPEN_BOOKING');
            ELSIF EXTRACT(HOUR FROM slot_start AT TIME ZONE 'Asia/Ho_Chi_Minh') = 15 THEN
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = m3;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, m3, 3, slot_start, slot_start + make_interval(mins => m_dur), 110000, 'OPEN_BOOKING');
            ELSE
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = m4;
                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (next_id, m4, 3, slot_start, slot_start + make_interval(mins => m_dur), 110000, 'OPEN_BOOKING');
            END IF;
            next_id := next_id + 1;
        END LOOP;
    END LOOP;
END $$;

SELECT setval('showtimes_id_seq', (SELECT MAX(id) FROM showtimes));

-- Movie formats: every movie has 2D, plus the formats of the rooms that show it.
INSERT INTO movie_formats (movie_id, format)
SELECT id, '2D' FROM movies
UNION
SELECT DISTINCT s.movie_id,
       CASE r.room_type WHEN 'ROOM_3D' THEN '3D' WHEN 'ROOM_IMAX' THEN 'IMAX' ELSE '2D' END
FROM showtimes s JOIN screening_rooms r ON r.id = s.room_id
ON CONFLICT DO NOTHING;

-- --------------------------------------------------------------------
-- 9. F&B ITEMS & CONCESSIONS (PointOfSale)
-- Unified, high-quality concession menu without duplicates
-- --------------------------------------------------------------------
INSERT INTO fnb_items (id, item_name, item_type, unit_price, stock_quantity, is_available, image_url) VALUES
    (1, 'Solo Combo (1 Bắp + 1 Nước)', 'COMBO', 65000, 500, TRUE, 'https://images.unsplash.com/photo-1572177191856-3cde618dee1f?w=400&q=80'),
    (2, 'Couple Combo (1 Bắp Lớn + 2 Nước)', 'COMBO', 95000, 500, TRUE, 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=400&q=80'),
    (3, 'Family Party Pack (2 Bắp Lớn + 4 Nước + 1 Snack)', 'COMBO', 185000, 300, TRUE, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=80'),
    (4, 'Bắp Rang Bơ Phô Mai Thượng Hạng', 'POPCORN', 55000, 1000, TRUE, 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400&q=80'),
    (5, 'Bắp Rang Bơ Caramel Ngọt Ngào', 'POPCORN', 55000, 1000, TRUE, 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400&q=80'),
    (6, 'Bắp Rang Bơ Truyền Thống 64oz', 'POPCORN', 50000, 800, TRUE, 'https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?w=400&q=80'),
    (7, 'Nước Ngọt Coca-Cola Tươi 32oz', 'DRINK', 35000, 2000, TRUE, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&q=80'),
    (8, 'Nước Ngọt Sprite Chanh Tươi 32oz', 'DRINK', 35000, 2000, TRUE, 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=400&q=80'),
    (9, 'Nước Cam Ép Teppy Chai 327ml', 'DRINK', 28000, 500, TRUE, 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=400&q=80'),
    (10, 'Nước Khoáng Tinh Khiết Dasani 500ml', 'DRINK', 20000, 1000, TRUE, 'https://images.unsplash.com/photo-1523362628745-0c100150b504?w=400&q=80'),
    (11, 'Khoai Tây Chiên Lắc Phô Mai', 'POPCORN', 45000, 300, TRUE, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80'),
    (12, 'Xúc Xích Nướng Phô Mai Đức', 'POPCORN', 40000, 300, TRUE, 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80');

SELECT setval('fnb_items_id_seq', (SELECT MAX(id) FROM fnb_items));

-- --------------------------------------------------------------------
-- 10. PRICING RULES (RevenueOptimization)
-- --------------------------------------------------------------------
INSERT INTO pricing_rules (id, rule_name, rule_type, adjustment_type, adjustment_value, start_time, end_time, days_of_week, holiday_dates, customer_type, room_types, seat_types, effective_from, is_active) VALUES
    (1, 'Phụ thu giờ vàng', 'TIME_SLOT', 'FIXED', 10000, '18:00', '22:00', NULL, NULL, NULL, NULL, NULL, '2026-01-01', TRUE),
    (2, 'Phụ thu cuối tuần', 'DAY_OF_WEEK', 'FIXED', 15000, NULL, NULL, '6,7', NULL, NULL, NULL, NULL, '2026-01-01', TRUE),
    (3, 'Phụ thu Giáng sinh', 'HOLIDAY', 'PERCENT', 20, NULL, NULL, NULL, '2026-12-24,2026-12-25', NULL, NULL, NULL, '2026-01-01', TRUE),
    (4, 'Ưu đãi học sinh, sinh viên', 'CUSTOMER_TYPE', 'PERCENT', 10, NULL, NULL, NULL, NULL, 'STUDENT', NULL, NULL, '2026-01-01', TRUE);

SELECT setval('pricing_rules_id_seq', (SELECT MAX(id) FROM pricing_rules));

-- TRUNCATE ... users CASCADE empties pricing_base_matrix (FK updated_by), so restore it.
INSERT INTO pricing_base_matrix (room_type, seat_type, amount) VALUES
    ('ROOM_2D', 'STANDARD', 90000),
    ('ROOM_2D', 'VIP', 110000),
    ('ROOM_2D', 'SWEETBOX', 125000),
    ('ROOM_3D', 'STANDARD', 110000),
    ('ROOM_3D', 'VIP', 130000),
    ('ROOM_3D', 'SWEETBOX', 145000),
    ('ROOM_IMAX', 'STANDARD', 120000),
    ('ROOM_IMAX', 'VIP', 140000),
    ('ROOM_IMAX', 'SWEETBOX', 155000)
ON CONFLICT (room_type, seat_type) DO NOTHING;

-- --------------------------------------------------------------------
-- 11. COUPONS & PROMOTIONS (PointOfSale & RevenueOptimization)
-- --------------------------------------------------------------------
INSERT INTO coupons (id, campaign_name, code, description, discount_type, discount_value, min_order_amount, max_discount_amount, banner_url, is_featured_hero, display_order, is_active, expires_at) VALUES
    (1, 'Ưu đãi thành viên mới', 'CINEM20', 'Giảm trực tiếp 20.000đ cho đơn hàng từ 60.000đ', 'FIXED_AMOUNT', 20000, 60000, 20000, 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80', FALSE, 4, TRUE, NOW() + INTERVAL '30 days'),
    (2, 'Ưu đãi Bắp Nước Online', 'POPCORN10', 'Giảm 10% tối đa 30.000đ cho đơn bắp nước', 'PERCENTAGE', 10, 50000, 30000, 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?auto=format&fit=crop&w=1200&q=80', FALSE, 5, TRUE, NOW() + INTERVAL '30 days'),
    (3, 'Thanh toán MoMo giảm ngay', 'MOMOFNB', 'Ưu đãi thanh toán MoMo giảm 15.000đ cho đơn từ 50.000đ', 'FIXED_AMOUNT', 15000, 50000, 15000, 'https://images.unsplash.com/photo-1572177191856-3cde618dee1f?auto=format&fit=crop&w=1200&q=80', FALSE, 6, TRUE, NOW() + INTERVAL '60 days'),
    (4, 'Black Friday IMAX Laser', 'BFIMAX40', 'Giảm 40% vé phòng IMAX Laser trong dịp ưu đãi Black Friday', 'PERCENTAGE', 40, 100000, 60000, 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80', FALSE, 2, TRUE, NOW() + INTERVAL '45 days'),
    (5, 'Giáng sinh ở rạp', 'NOEL30', 'Combo Giáng Sinh giảm 30% khi đặt trước online', 'PERCENTAGE', 30, 80000, 50000, 'https://images.unsplash.com/photo-1512389142860-9c449e58a543?auto=format&fit=crop&w=1200&q=80', FALSE, 1, TRUE, NOW() + INTERVAL '60 days'),
    (6, 'Đặc quyền Cinem Gold', 'VIPMEMBER', 'Đặc quyền thành viên Cinem Gold giảm trực tiếp 25.000đ', 'FIXED_AMOUNT', 25000, 70000, 25000, 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80', FALSE, 3, TRUE, NOW() + INTERVAL '90 days');

SELECT setval('coupons_id_seq', (SELECT MAX(id) FROM coupons));

-- --------------------------------------------------------------------
-- 11.1 LANDING PAGE HERO SLIDES (Synced with Movies & Promotions)
-- --------------------------------------------------------------------
INSERT INTO landing_hero_slides (id, kind, slide_type, movie_id, coupon_id, display_order, is_active) VALUES
    (1, 'Phim hot nhất tuần', 'MOVIE', 1, NULL, 1, TRUE),
    (2, 'Ưu đãi Black Friday', 'PROMOTION', NULL, 4, 2, TRUE),
    (3, 'Đang chiếu', 'MOVIE', 3, NULL, 3, TRUE),
    (4, 'Sắp chiếu', 'MOVIE', 6, NULL, 4, TRUE),
    (5, 'Ưu đãi Giáng sinh', 'PROMOTION', NULL, 5, 5, TRUE),
    (6, 'Đang chiếu', 'MOVIE', 4, NULL, 6, TRUE);

SELECT setval('landing_hero_slides_id_seq', (SELECT MAX(id) FROM landing_hero_slides));

-- --------------------------------------------------------------------
-- 12. KNOWLEDGE BASE FOR CINEMBOT (CustomerEngagement RAG)
-- --------------------------------------------------------------------
INSERT INTO knowledge_documents (id, title, category, content, metadata) VALUES
    (
        1,
        'Quy định đổi trả và hoàn tiền vé',
        'POLICY',
        'Vé xem phim đã thanh toán thành công qua hệ thống trực tuyến CINEM không thể hoàn tiền mặt theo chính sách rạp. Khách hàng có thể dời suất chiếu tối thiểu trước 60 phút trước giờ phim bắt đầu bằng cách liên hệ hotline 1900-CINEM hoặc đến quầy vé tại rạp.',
        '{"updated": "2026-11-05", "author": "CINEM Support Team"}'::jsonb
    ),
    (
        2,
        'Quy định phân loại độ tuổi xem phim theo Luật Điện ảnh',
        'POLICY',
        'Theo quy định chính thức của Cục Điện ảnh Việt Nam:
- P: Phim phổ biến cho mọi lứa tuổi khán giả.
- K: Khán giả dưới 13 tuổi xem cùng phụ huynh hoặc người giám hộ.
- T13: Khán giả từ đủ 13 tuổi trở lên.
- T16: Khán giả từ đủ 16 tuổi trở lên.
- T18: Khán giả từ đủ 18 tuổi trở lên.
Nhân viên soát vé có quyền kiểm tra giấy tờ tùy thân (CCCD, thẻ học sinh) trước khi vào phòng chiếu.',
        '{"updated": "2026-11-05", "source": "Vietnam Cinema Bureau"}'::jsonb
    ),
    (
        3,
        'Chương trình thành viên Cinem Rewards và điểm thưởng',
        'THEATER_INFO',
        'Mỗi chi tiêu tại CINEM (mua vé trực tuyến hoặc quầy F&B) đều được tích lũy 5% giá trị đơn hàng thành điểm thưởng (1 điểm = 1.000 VNĐ). Điểm thưởng có thể dùng để khấu trừ trực tiếp khi mua bắp nước hoặc đổi vé xem phim miễn phí. Các hạng thành viên: Silver, Gold, Platinum mang lại nhiều quyền lợi độc quyền.',
        '{"updated": "2026-11-05"}'::jsonb
    ),
    (
        4,
        'Trải nghiệm công nghệ phòng chiếu IMAX Laser và âm thanh Dolby Atmos',
        'THEATER_INFO',
        'Phòng chiếu IMAX Laser tại Cinem Cineplex (72 Lê Thánh Tôn, Quận 1) được trang bị hệ thống máy chiếu Laser 4K thế hệ mới nhất, mang lại độ tương phản sắc nét gấp đôi chuẩn thường và âm thanh đa kênh 12-channel sống động chân thực từng chi tiết.',
        '{"updated": "2026-11-05"}'::jsonb
    ),
    (
        5,
        'Sau khi thanh toán thành công, nhận vé ở đâu?',
        'FAQ',
        'Sau khi thanh toán thành công, hệ thống tạo vé điện tử kèm mã vé và mã QR. Nếu đơn hàng có địa chỉ email, vé sẽ được gửi tới địa chỉ đó. Thành viên đã đăng nhập có thể xem lại đơn hàng trong mục Vé của tôi; khi cần tra cứu, hãy chuẩn bị mã đơn hàng bắt đầu bằng CNM-.',
        '{"updated": "2026-12-02", "source": "backend-verified", "scope": "ticketing"}'::jsonb
    ),
    (
        6,
        'Mã QR không quét được thì sao?',
        'FAQ',
        'Nếu mã QR không quét được, hãy đưa mã vé cho nhân viên tại cửa phòng chiếu. Backend có luồng check-in thủ công bằng mã vé để nhân viên hỗ trợ thay cho việc quét QR. Mã QR hợp lệ phải khớp với vé, suất chiếu và ghế tương ứng.',
        '{"updated": "2026-12-02", "source": "backend-verified", "scope": "ticketing"}'::jsonb
    ),
    (
        7,
        'Đặt vé nhóm như thế nào?',
        'FAQ',
        'Khi đặt vé nhóm, hệ thống có thể tự tìm từ 2 đến 8 ghế liền nhau trong cùng một hàng. Bạn có thể chọn loại ghế ưu tiên và yêu cầu hệ thống giữ ghế trong lúc tiếp tục thanh toán. Nếu không tìm được cụm ghế phù hợp, hãy giảm số lượng ghế hoặc chọn suất chiếu khác.',
        '{"updated": "2026-12-02", "source": "backend-verified", "scope": "group-booking"}'::jsonb
    ),
    (
        8,
        'Ghế đã chọn được giữ trong bao lâu?',
        'FAQ',
        'Ghế được giữ tạm thời trên hệ thống trong 5 phút. Nếu không hoàn tất quy trình đặt vé trong thời gian này, khóa ghế sẽ hết hạn và ghế có thể được khách hàng khác chọn. Ghế đã bán sẽ được kiểm tra riêng trong cơ sở dữ liệu và không thể đặt trùng.',
        '{"updated": "2026-12-02", "source": "backend-verified", "scope": "seat-lock"}'::jsonb
    ),
    (
        9,
        'Thanh toán thất bại thì sao?',
        'FAQ',
        'Khi giao dịch thanh toán thất bại hoặc bị hủy, đơn hàng được đánh dấu PAYMENT_FAILED. Các vé tạm thời của đơn bị xóa, khóa ghế được giải phóng và đơn bắp nước liên quan bị hủy. Bạn cần thực hiện lại quy trình đặt vé và thanh toán nếu vẫn muốn mua vé.',
        '{"updated": "2026-12-02", "source": "backend-verified", "scope": "payment"}'::jsonb
    ),
    (
        10,
        'Khi nào có thể soát vé?',
        'FAQ',
        'Nhân viên có thể soát vé từ 30 phút trước giờ bắt đầu suất chiếu đến 20 phút sau giờ bắt đầu. Vé phải là vé đã phát hành, đơn hàng đã thanh toán và chưa được sử dụng. Hệ thống từ chối mã QR không hợp lệ, vé đã soát, vé chưa thanh toán hoặc suất chiếu đã bị hủy.',
        '{"updated": "2026-12-02", "source": "backend-verified", "scope": "check-in"}'::jsonb
    ),
    (
        11,
        'Giá vé được tính như thế nào?',
        'PRICING_INFO',
        'Giá vé bắt đầu từ giá cơ sở của suất chiếu. Hệ thống điều chỉnh giá theo loại ghế dựa trên bảng giá cơ sở của từng loại phòng, sau đó áp dụng các quy tắc giá đang có hiệu lực theo khung giờ, ngày trong tuần, ngày lễ hoặc loại khách hàng. Quy tắc có thể là một khoản tiền cố định hoặc một tỷ lệ phần trăm. Giá cuối cùng được làm tròn đến đơn vị 1.000 đồng và không thấp hơn 0 đồng.',
        '{"updated": "2026-12-03", "source": "backend-verified", "scope": "pricing"}'::jsonb
    ),
    (
        12,
        'Giá Standard, VIP và Sweetbox khác nhau thế nào?',
        'PRICING_INFO',
        'Hệ thống lưu bảng giá cơ sở theo loại phòng 2D, 3D và IMAX, đồng thời phân biệt ghế Standard, VIP và Sweetbox. Ghế Standard là mốc tham chiếu; VIP và Sweetbox được tính theo phần chênh lệch của loại ghế trong bảng giá hiện hành. Vì quản trị viên có thể cập nhật bảng giá, không nên coi một mức tiền cố định trong tài liệu này là giá bán cuối cùng.',
        '{"updated": "2026-12-03", "source": "backend-verified", "scope": "pricing"}'::jsonb
    ),
    (
        13,
        'Phụ thu và ưu đãi được áp dụng ra sao?',
        'PRICING_INFO',
        'Các quy tắc giá đang hoạt động được kiểm tra theo điều kiện của chúng, gồm loại phòng, loại ghế, khung giờ, ngày trong tuần, ngày lễ, khoảng thời gian hiệu lực và loại khách hàng. Hệ thống chọn quy tắc phù hợp có độ ưu tiên cao nhất trong từng nhóm quy tắc. Quy tắc theo khách hàng được tính là giảm giá; các nhóm quy tắc khác được tính là phụ thu. Mức tiền thực tế cần lấy từ bảng giá và quy tắc đang hoạt động tại thời điểm đặt vé.',
        '{"updated": "2026-12-03", "source": "backend-verified", "scope": "pricing"}'::jsonb
    ),
    (
        14,
        'Thứ 3 có luôn được giảm giá không?',
        'PRICING_INFO',
        'Hệ thống không mặc định giảm giá vào thứ 3. Ưu đãi theo ngày trong tuần chỉ được áp dụng khi quản trị viên tạo và kích hoạt một quy tắc giá phù hợp. Vì vậy, hãy kiểm tra quy tắc giá hiện hành thay vì mặc định rằng mọi thứ 3 đều được giảm.',
        '{"updated": "2026-12-03", "source": "backend-verified", "scope": "pricing"}'::jsonb
    );

SELECT setval('knowledge_documents_id_seq', (SELECT MAX(id) FROM knowledge_documents));


-- --------------------------------------------------------------------
-- 13. SEED BOOKING ORDERS & CHECKED-IN TICKETS (FOR UC09 VERIFIED REVIEWS TESTING)
-- --------------------------------------------------------------------
INSERT INTO booking_orders (id, order_code, user_id, showtime_id, seat_subtotal, fnb_subtotal, discount_amount, total_amount, status, created_at)
VALUES
    (1, 'ORD-DEMO-CHECKEDIN-001', 4, 1, 120000, 0, 0, 120000, 'PAID', NOW() - INTERVAL '2 hours'),
    (2, 'ORD-DEMO-CHECKEDIN-002', 4, 6, 90000, 0, 0, 90000, 'PAID', NOW() - INTERVAL '1 day'),
    (3, 'ORD-DEMO-CHECKEDIN-003', 5, 1, 120000, 0, 0, 120000, 'PAID', NOW() - INTERVAL '3 hours')
ON CONFLICT (id) DO NOTHING;

SELECT setval('booking_orders_id_seq', (SELECT MAX(id) FROM booking_orders));

INSERT INTO tickets (ticket_uuid, ticket_code, booking_order_id, showtime_id, seat_id, seat_code, unit_price, qr_payload, hmac_signature, status, checked_in_at, checked_in_by)
VALUES
    ('a0000000-0000-0000-0000-000000000001', 'TCK-DEMO-001', 1, 1, 1, 'A1', 120000, 'QR-PAYLOAD-001', 'HMAC-SIG-001', 'CHECKED_IN', NOW() - INTERVAL '90 minutes', 3),
    ('a0000000-0000-0000-0000-000000000002', 'TCK-DEMO-002', 2, 6, 41, 'A1', 90000, 'QR-PAYLOAD-002', 'HMAC-SIG-002', 'CHECKED_IN', NOW() - INTERVAL '23 hours', 3),
    ('a0000000-0000-0000-0000-000000000003', 'TCK-DEMO-003', 3, 1, 2, 'A2', 120000, 'QR-PAYLOAD-003', 'HMAC-SIG-003', 'CHECKED_IN', NOW() - INTERVAL '2 hours', 3)
ON CONFLICT (ticket_code) DO NOTHING;

-- --------------------------------------------------------------------
-- 14. SEED MOVIE REVIEWS & RATING STATS (FOR UC09 VERIFIED REVIEWS)
-- --------------------------------------------------------------------
INSERT INTO movie_reviews (id, movie_id, user_id, rating_stars, review_text, is_verified_buyer, sentiment_score, created_at)
VALUES
    -- Movie 1: Dune: Hành Tinh Cát - Phần Hai
    (1, 1, 4, 5, 'Trải nghiệm IMAX Laser đỉnh cao thực sự! Phần âm thanh của Hans Zimmer rung chuyển cả phòng chiếu, hình ảnh đại cảnh sa mạc Arrakis quá hoành tráng. Xứng đáng là siêu phẩm sci-fi thế kỷ.', TRUE, 0.95, NOW() - INTERVAL '1 day'),
    (2, 1, 5, 5, 'Diễn xuất của Timothée Chalamet và Zendaya quá đỉnh, chemistry bùng nổ. Nhịp phim dồn dập hơn hẳn phần 1, trường đoạn cưỡi sâu cát mãn nhãn 10/10!', TRUE, 0.92, NOW() - INTERVAL '22 hours'),
    (3, 1, 6, 5, 'Phim quá hay, xem 166 phút mà cảm giác trôi qua như 30 phút. Rạp Cinem điều hòa mát mẻ, âm thanh vòm Dolby Atmos cực nét.', TRUE, 0.88, NOW() - INTERVAL '18 hours'),
    (4, 1, 3, 4, 'Hình ảnh và âm thanh 10/10 không có điểm gì để chê. Trừ 1 sao vì cái kết hơi gấp gáp đối với những ai chưa từng đọc qua nguyên tác tiểu thuyết.', TRUE, 0.75, NOW() - INTERVAL '14 hours'),
    (5, 1, 8, 5, 'Must-watch trên màn hình IMAX! Xem lại lần 2 vẫn sởn gai ốc ở phân cảnh đại chiến cuối phim. Bắp phô mai tại rạp cũng rất giòn ngon.', TRUE, 0.96, NOW() - INTERVAL '8 hours'),

    -- Movie 2: Thám Tử Conan: Ngôi Sao 5 Cánh 1 Triệu Đô
    (6, 2, 10, 5, 'Màn kết hợp giữa Kaito Kid và Heiji đỉnh nóc kịch trần! Pha hành động kiếm đạo ở Hakodate vẽ siêu mượt, plot twist thân thế Kid cuối phim làm cả rạp ồ lên.', TRUE, 0.94, NOW() - INTERVAL '2 days'),
    (7, 2, 9, 4, 'Yếu tố phá án hơi ít hơn các phần movie trước nhưng bù lại hành động mãn nhãn và nhạc phim của Aiko siêu bắt tai. Rất đáng tiền vé!', TRUE, 0.81, NOW() - INTERVAL '36 hours'),
    (8, 2, 7, 5, 'Fan Conan 15 năm không hề thất vọng. Rạp Cinem soát vé QR rất nhanh gọn, không phải xếp hàng chờ đợi.', TRUE, 0.90, NOW() - INTERVAL '20 hours'),
    (9, 2, 4, 5, 'Phim giải trí cực đã cho fan anime trinh thám. Cảnh rượt đuổi máy bay trực thăng và khinh khí cầu căng như dây đàn!', TRUE, 0.89, NOW() - INTERVAL '12 hours'),

    -- Movie 3: Mai
    (10, 3, 5, 5, 'Phương Anh Đào diễn xuất thần, ánh mắt chất chứa bao nhiêu nỗi đau và uất ức. Phim chạm đến góc khuất sâu sắc của người phụ nữ, rạp ai cũng sụt sùi.', TRUE, 0.92, NOW() - INTERVAL '3 days'),
    (11, 3, 6, 4, 'Hình ảnh và góc quay chung cư cổ kính chỉn chu vượt bậc của đạo diễn Trấn Thành. Ca khúc của Phan Mạnh Quỳnh cất lên đúng đoạn cao trào rất thấm.', TRUE, 0.83, NOW() - INTERVAL '2 days'),
    (12, 3, 10, 5, 'Câu thoại "Cảm ơn vì đã không đợi" làm mình day dứt mãi. Một bộ phim lắng đọng về tình yêu, số phận và sự hi sinh.', TRUE, 0.90, NOW() - INTERVAL '1 day'),
    (13, 3, 8, 3, 'Nửa đầu phim duyên dáng và hài hước vừa vặn, nửa sau cảm giác hơi bi kịch hóa quá đà. Dù vậy diễn xuất của dàn diễn viên chính phụ đều rất tròn vai.', TRUE, 0.60, NOW() - INTERVAL '16 hours'),
    (14, 3, 7, 5, 'Ghế ngồi phòng chiếu êm, âm thanh ấm rõ lời thoại. Một tác phẩm đáng xem cùng người thương.', TRUE, 0.87, NOW() - INTERVAL '6 hours'),

    -- Movie 4: Quật Mộ Trùng Ma (Exhuma)
    (15, 4, 7, 5, 'Không khí kinh dị tâm linh phương Đông ngột ngạt và lôi cuốn đến nghẹt thở! Kim Go Eun lên đồng đỉnh thực sự, Lee Do Hyun ngầu đét với các hình xăm kinh chú.', TRUE, 0.95, NOW() - INTERVAL '2 days'),
    (16, 4, 4, 5, 'Âm thanh tiếng trống và tụng kinh dồn dập rợn tóc gáy trên hệ thống loa vòm của Cinem. Cốt truyện phong thủy lồng ghép lịch sử rất sâu sắc.', TRUE, 0.91, NOW() - INTERVAL '1 day'),
    (17, 4, 8, 4, 'Nửa đầu 10/10 thuần kinh dị phong thủy, nửa sau chuyển hướng quái vật hơi đột ngột nhưng kỹ xảo và bầu không khí vẫn xử lý rất chắc tay.', TRUE, 0.80, NOW() - INTERVAL '15 hours'),
    (18, 4, 6, 5, 'Phim xuất sắc nhất thể loại kinh dị bí ẩn đầu năm nay. Ghế Sweetbox ngồi êm ru, coi phim rùng rợn ôm người yêu bao đã!', TRUE, 0.93, NOW() - INTERVAL '4 hours'),

    -- Movie 5: Kung Fu Panda 4
    (19, 5, 9, 5, 'Bé nhà mình thích mê! Gấu Po vẫn giữ phong độ hài hước, tạo hình mụ phù thủy biến hình Tắc Kè Hoa rất ấn tượng.', TRUE, 0.90, NOW() - INTERVAL '3 days'),
    (20, 5, 5, 4, 'Phim hoạt hình giải trí cuối tuần nhẹ nhàng cho cả gia đình. Bắp nước combo ngọt ngon lành, rạp sạch đẹp.', TRUE, 0.82, NOW() - INTERVAL '1 day'),
    (21, 5, 10, 5, 'Kỹ xảo DreamWorks chưa bao giờ làm thất vọng, màn chiến đấu võ thuật kung fu uyển chuyển và mãn nhãn!', TRUE, 0.92, NOW() - INTERVAL '10 hours')
ON CONFLICT (id) DO NOTHING;

SELECT setval('movie_reviews_id_seq', (SELECT MAX(id) FROM movie_reviews));

-- Update rating statistics on movies catalog
UPDATE movies SET rating_average = 4.80, review_count = 5 WHERE id = 1;
UPDATE movies SET rating_average = 4.75, review_count = 4 WHERE id = 2;
UPDATE movies SET rating_average = 4.40, review_count = 5 WHERE id = 3;
UPDATE movies SET rating_average = 4.75, review_count = 4 WHERE id = 4;
UPDATE movies SET rating_average = 4.67, review_count = 3 WHERE id = 5;
