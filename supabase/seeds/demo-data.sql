-- ====================================================================
-- CINEM CINEMA SYSTEM - DEMO & SEED DATA (V2 - SAD Bounded Contexts)
-- Seed Script: demo-data.sql
-- ====================================================================

-- 1. USERS (IdentityAccess)
-- Default password: password123 (BCrypt hash)
INSERT INTO users (email, password_hash, full_name, phone_number, role, status) VALUES
    ('admin@cinem.vn', '$2a$10$X7vQ4Jd11q9lH4tZ.4cXeO0P6kHlW7Zz1V6f5D4E3C2B1A0/98765', 'System Administrator', '0901234567', 'ROLE_ADMIN', 'ACTIVE'),
    ('manager@cinem.vn', '$2a$10$X7vQ4Jd11q9lH4tZ.4cXeO0P6kHlW7Zz1V6f5D4E3C2B1A0/98765', 'Cinema Operations Manager', '0902345678', 'ROLE_STAFF', 'ACTIVE'),
    ('staff@cinem.vn', '$2a$10$X7vQ4Jd11q9lH4tZ.4cXeO0P6kHlW7Zz1V6f5D4E3C2B1A0/98765', 'Ticket Check-in Staff', '0903456789', 'ROLE_STAFF', 'ACTIVE'),
    ('customer@cinem.vn', '$2a$10$X7vQ4Jd11q9lH4tZ.4cXeO0P6kHlW7Zz1V6f5D4E3C2B1A0/98765', 'Phan Huu Danh (Customer)', '0909876543', 'ROLE_CUSTOMER', 'ACTIVE')
ON CONFLICT (email) DO NOTHING;

-- 2. LOYALTY ACCOUNTS (CustomerEngagement)
INSERT INTO loyalty_accounts (user_id, current_points, membership_tier)
SELECT id, 150, 'GOLD' FROM users WHERE email = 'customer@cinem.vn'
ON CONFLICT (user_id) DO NOTHING;

-- 3. GENRES & MOVIES (TheaterCatalog)
INSERT INTO genres (name, slug) VALUES
    ('Hành Động', 'hanh-dong'),
    ('Khoa Học Viễn Tưởng', 'khoa-hoc-vien-tuong'),
    ('Hoạt Hình', 'hoat-hinh'),
    ('Kinh Dị', 'kinh-di'),
    ('Tình Cảm', 'tinh-cam'),
    ('Hài Hước', 'hai-huoc')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO movies (title, synopsis, duration_minutes, release_date, age_rating, poster_url, trailer_url, status) VALUES
    (
        'Dune: Hành Tinh Cát - Phần Hai',
        'Paul Atreides hợp tác với Chani và người Fremen trong khi tìm cách trả thù những kẻ đã hủy diệt gia đình anh.',
        166,
        '2026-10-15',
        'T16',
        'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800',
        'https://www.youtube.com/watch?v=Way9Dexny3w',
        'NOW_SHOWING'
    ),
    (
        'Thám Tử Conan: Ngôi Sao 5 Cánh 1 Triệu Đô',
        'Cuộc đối đầu kịch tính tại Hakodate giữa siêu trộm Kaito Kid và thám tử miền Tây Hattori Heiji.',
        110,
        '2026-10-20',
        'K',
        'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800',
        'https://www.youtube.com/watch?v=kR2w5eMhK8g',
        'NOW_SHOWING'
    ),
    (
        'Spider-Man: Beyond the Spider-Verse',
        'Phần tiếp theo của hành trình du hành đa vũ trụ của Người Nhện Miles Morales.',
        140,
        '2026-11-20',
        'P',
        'https://images.unsplash.com/photo-1635805737707-575885ab0820?q=80&w=800',
        'https://www.youtube.com/watch?v=cqGjhVJWtEg',
        'COMING_SOON'
    )
ON CONFLICT DO NOTHING;

INSERT INTO movie_genres (movie_id, genre_id)
SELECT m.id, g.id FROM movies m, genres g 
WHERE m.title LIKE 'Dune%' AND g.slug IN ('hanh-dong', 'khoa-hoc-vien-tuong')
ON CONFLICT DO NOTHING;

-- 4. SCREENING ROOMS & PHYSICAL SEATS (TheaterCatalog)
INSERT INTO screening_rooms (name, room_type, total_seats, status) VALUES
    ('Phòng Chiếu 01 (IMAX)', 'ROOM_IMAX', 40, 'ACTIVE'),
    ('Phòng Chiếu 02 (Standard 2D)', 'ROOM_2D', 30, 'ACTIVE')
ON CONFLICT (name) DO NOTHING;

DO $$
DECLARE
    room1_id BIGINT;
    room2_id BIGINT;
    r TEXT;
    c INT;
    stype TEXT;
    scode TEXT;
BEGIN
    SELECT id INTO room1_id FROM screening_rooms WHERE name = 'Phòng Chiếu 01 (IMAX)' LIMIT 1;
    IF room1_id IS NOT NULL THEN
        FOREACH r IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
            FOR c IN 1..10 LOOP
                scode := r || LPAD(c::text, 2, '0'); -- e.g. "A01", "C08"
                IF r IN ('A', 'B') THEN
                    stype := 'STANDARD';
                ELSIF r = 'C' THEN
                    stype := 'VIP';
                ELSE
                    stype := 'SWEETBOX';
                END IF;
                
                INSERT INTO physical_seats (room_id, seat_row, seat_column, seat_code, seat_type, is_active)
                VALUES (room1_id, r, c, scode, stype, TRUE)
                ON CONFLICT (room_id, seat_row, seat_column) DO NOTHING;
            END LOOP;
        END LOOP;
    END IF;

    -- Room 02: 3 rows x 10 columns of standard seats (30 seats), matching total_seats.
    SELECT id INTO room2_id FROM screening_rooms WHERE name = 'Phòng Chiếu 02 (Standard 2D)' LIMIT 1;
    IF room2_id IS NOT NULL THEN
        FOREACH r IN ARRAY ARRAY['A', 'B', 'C'] LOOP
            FOR c IN 1..10 LOOP
                INSERT INTO physical_seats (room_id, seat_row, seat_column, seat_code, seat_type, is_active)
                VALUES (room2_id, r, c, r || LPAD(c::text, 2, '0'), 'STANDARD', TRUE)
                ON CONFLICT (room_id, seat_row, seat_column) DO NOTHING;
            END LOOP;
        END LOOP;
    END IF;
END $$;

-- 5. CONCESSIONS & F&B (PointOfSale)
INSERT INTO fnb_items (item_name, item_type, unit_price, stock_quantity, image_url, is_available) VALUES
    ('Bắp Rang Bơ (Ngọt)', 'POPCORN', 55000, 200, 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?q=80&w=600', TRUE),
    ('Bắp Rang Bơ (Phô Mai)', 'POPCORN', 65000, 150, 'https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?q=80&w=600', TRUE),
    ('Coca-Cola Lạnh (Size L)', 'DRINK', 35000, 300, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600', TRUE),
    ('Combo Solo (1 Bắp Ngọt + 1 Nước)', 'COMBO', 80000, 100, 'https://images.unsplash.com/photo-1585647347384-2593bc35786b?q=80&w=600', TRUE),
    ('Combo Couple (1 Bắp Lớn + 2 Nước)', 'COMBO', 115000, 80, 'https://images.unsplash.com/photo-1585647347384-2593bc35786b?q=80&w=600', TRUE)
ON CONFLICT DO NOTHING;

-- 6. SHOWTIMES (TheaterCatalog)
INSERT INTO showtimes (movie_id, room_id, start_time, end_time, base_price, status)
SELECT 
    (SELECT id FROM movies WHERE title LIKE 'Dune%' LIMIT 1),
    (SELECT id FROM screening_rooms WHERE name = 'Phòng Chiếu 01 (IMAX)' LIMIT 1),
    ((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + TIME '18:30:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    ((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + TIME '21:16:00') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    120000,
    'OPEN_BOOKING'
WHERE EXISTS (SELECT 1 FROM movies WHERE title LIKE 'Dune%')
  AND EXISTS (SELECT 1 FROM screening_rooms WHERE name = 'Phòng Chiếu 01 (IMAX)')
ON CONFLICT DO NOTHING;

-- 6b. MOVIE FORMATS & FILM STRIP DATA (TheaterCatalog)
INSERT INTO movie_formats (movie_id, format)
SELECT id, '2D' FROM movies
ON CONFLICT DO NOTHING;

INSERT INTO movie_formats (movie_id, format)
SELECT id, 'IMAX' FROM movies WHERE title LIKE 'Dune%'
ON CONFLICT DO NOTHING;

INSERT INTO movie_genres (movie_id, genre_id)
SELECT m.id, g.id FROM movies m, genres g
WHERE m.title LIKE 'Thám Tử Conan%' AND g.slug IN ('hoat-hinh', 'hanh-dong')
ON CONFLICT DO NOTHING;

-- 7 days of showtimes: Dune in the IMAX room, Conan in the 2D room
INSERT INTO showtimes (movie_id, room_id, start_time, end_time, base_price, status)
SELECT m.id, r.id,
       (((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + d.day) + t.start_at) AT TIME ZONE 'Asia/Ho_Chi_Minh',
       (((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + d.day) + t.start_at) AT TIME ZONE 'Asia/Ho_Chi_Minh' + INTERVAL '170 minutes',
       t.price, 'OPEN_BOOKING'
FROM generate_series(0, 6) AS d(day)
CROSS JOIN (VALUES (TIME '14:00', 130000), (TIME '21:30', 150000)) AS t(start_at, price)
JOIN movies m ON m.title LIKE 'Dune%'
JOIN screening_rooms r ON r.name = 'Phòng Chiếu 01 (IMAX)'
WHERE NOT EXISTS (
    SELECT 1 FROM showtimes s
    WHERE s.movie_id = m.id AND s.room_id = r.id
      AND s.start_time = (((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + d.day) + t.start_at) AT TIME ZONE 'Asia/Ho_Chi_Minh'
);

INSERT INTO showtimes (movie_id, room_id, start_time, end_time, base_price, status)
SELECT m.id, r.id,
       (((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + d.day) + t.start_at) AT TIME ZONE 'Asia/Ho_Chi_Minh',
       (((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + d.day) + t.start_at) AT TIME ZONE 'Asia/Ho_Chi_Minh' + INTERVAL '115 minutes',
       t.price, 'OPEN_BOOKING'
FROM generate_series(0, 6) AS d(day)
CROSS JOIN (VALUES (TIME '10:00', 80000), (TIME '16:00', 90000)) AS t(start_at, price)
JOIN movies m ON m.title LIKE 'Thám Tử Conan%'
JOIN screening_rooms r ON r.name = 'Phòng Chiếu 02 (Standard 2D)'
WHERE NOT EXISTS (
    SELECT 1 FROM showtimes s
    WHERE s.movie_id = m.id AND s.room_id = r.id
      AND s.start_time = (((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + d.day) + t.start_at) AT TIME ZONE 'Asia/Ho_Chi_Minh'
);

-- 7. PRICING RULES (RevenueOptimization)
INSERT INTO pricing_rules (rule_name, room_type, seat_type, surcharge_amount, discount_percentage, applies_on_weekend, peak_start_hour, peak_end_hour, is_active) VALUES
    ('Phụ thu VIP Giờ Vàng', 'ROOM_2D', 'VIP', 20000, 0.0, TRUE, 18, 22, TRUE),
    ('Phụ thu SWEETBOX', 'ROOM_2D', 'SWEETBOX', 35000, 0.0, TRUE, 18, 22, TRUE),
    ('Phụ thu Phòng IMAX Laser', 'ROOM_IMAX', 'STANDARD', 30000, 0.0, TRUE, 18, 22, TRUE)
ON CONFLICT DO NOTHING;

-- 8. KNOWLEDGE DOCUMENTS FOR CINEMBOT (CustomerEngagement)
INSERT INTO knowledge_documents (title, category, content, metadata) VALUES
    (
        'Quy định đổi trả và hoàn tiền vé',
        'POLICY',
        'Vé xem phim đã thanh toán thành công qua hệ thống trực tuyến CINEM không thể hoàn tiền mặt theo chính sách rạp. Khách hàng có thể dời suất chiếu tối thiểu trước 60 phút trước giờ phim bắt đầu bằng cách liên hệ hotline 1900-CINEM.',
        '{"updated": "2026-11-03", "author": "CINEM Support"}'::jsonb
    ),
    (
        'Quy định phân loại độ tuổi xem phim',
        'POLICY',
        'Theo quy định của Cục Điện ảnh: P: Phim phổ biến cho mọi khán giả; K: Khán giả dưới 13 tuổi xem cùng cha mẹ/người giám hộ; T13: Khán giả từ đủ 13 tuổi trở lên; T16: Khán giả từ đủ 16 tuổi trở lên; T18: Khán giả từ đủ 18 tuổi trở lên. Nhân viên có quyền kiểm tra CCCD khi soát vé.',
        '{"updated": "2026-11-03", "source": "Vietnam Cinema Bureau"}'::jsonb
    ),
    (
        'Chương trình thành viên và tích lũy điểm',
        'THEATER_INFO',
        'Khách hàng thành viên CINEM được tích lũy 5% tổng giá trị giao dịch thành điểm thưởng (1 điểm = 1.000 VNĐ). Điểm thưởng có thể đổi lấy bắp rang bơ, nước ngọt hoặc voucher giảm giá vé.',
        '{"updated": "2026-11-03"}'::jsonb
    )
ON CONFLICT DO NOTHING;
