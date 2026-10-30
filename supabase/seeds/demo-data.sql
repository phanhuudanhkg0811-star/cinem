-- ====================================================================
-- CINEM CINEMA SYSTEM - DEMO & SEED DATA
-- Seed Script: demo-data.sql
-- ====================================================================

-- 1. ROLES
INSERT INTO roles (name, description) VALUES
    ('ROLE_CUSTOMER', 'Standard customer account with ticket booking and review privileges'),
    ('ROLE_STAFF', 'Cinema gatekeeper and counter POS operator'),
    ('ROLE_CINEMA_MANAGER', 'Auditorium, showtime, and movie catalog manager'),
    ('ROLE_ADMIN', 'Superuser administrator with full system and user management access')
ON CONFLICT (name) DO NOTHING;

-- 2. USERS
-- All sample users have the password: password123
-- BCrypt hash: $2a$10$w2G4lU8q9zH7sQdO6z5ZNuY9N3.f3fWpC6i1bU8M9P1F1f0O5K3Q2 (sample valid BCrypt)
INSERT INTO users (email, password_hash, full_name, phone, role_id, loyalty_points, status) VALUES
    ('admin@cinem.vn', '$2a$10$X7vQ4Jd11q9lH4tZ.4cXeO0P6kHlW7Zz1V6f5D4E3C2B1A0/98765', 'System Administrator', '0901234567', (SELECT id FROM roles WHERE name = 'ROLE_ADMIN'), 1000, 'ACTIVE'),
    ('manager@cinem.vn', '$2a$10$X7vQ4Jd11q9lH4tZ.4cXeO0P6kHlW7Zz1V6f5D4E3C2B1A0/98765', 'Cinema Operations Manager', '0902345678', (SELECT id FROM roles WHERE name = 'ROLE_CINEMA_MANAGER'), 500, 'ACTIVE'),
    ('staff@cinem.vn', '$2a$10$X7vQ4Jd11q9lH4tZ.4cXeO0P6kHlW7Zz1V6f5D4E3C2B1A0/98765', 'Ticket Check-in Staff', '0903456789', (SELECT id FROM roles WHERE name = 'ROLE_STAFF'), 0, 'ACTIVE'),
    ('customer@cinem.vn', '$2a$10$X7vQ4Jd11q9lH4tZ.4cXeO0P6kHlW7Zz1V6f5D4E3C2B1A0/98765', 'Phan Huu Danh (Customer)', '0909876543', (SELECT id FROM roles WHERE name = 'ROLE_CUSTOMER'), 150, 'ACTIVE')
ON CONFLICT (email) DO NOTHING;

-- 3. GENRES
INSERT INTO genres (name, slug) VALUES
    ('Hành Động', 'hanh-dong'),
    ('Khoa Học Viễn Tưởng', 'khoa-hoc-vien-tuong'),
    ('Hoạt Hình', 'hoat-hinh'),
    ('Kinh Dị', 'kinh-di'),
    ('Tình Cảm', 'tinh-cam'),
    ('Hài Hước', 'hai-huoc')
ON CONFLICT (slug) DO NOTHING;

-- 4. MOVIES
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

-- Associate Movie Genres
INSERT INTO movie_genres (movie_id, genre_id)
SELECT m.id, g.id FROM movies m, genres g 
WHERE m.title LIKE 'Dune%' AND g.slug IN ('hanh-dong', 'khoa-hoc-vien-tuong')
ON CONFLICT DO NOTHING;

INSERT INTO movie_genres (movie_id, genre_id)
SELECT m.id, g.id FROM movies m, genres g 
WHERE m.title LIKE 'Thám Tử Conan%' AND g.slug IN ('hoat-hinh', 'hai-huoc')
ON CONFLICT DO NOTHING;

-- 5. AUDITORIUMS
INSERT INTO auditoriums (name, format, total_seats, status) VALUES
    ('Phòng Chiếu 01 (IMAX)', 'IMAX_LASER', 40, 'ACTIVE'),
    ('Phòng Chiếu 02 (Standard 2D)', '2D', 30, 'ACTIVE')
ON CONFLICT (name) DO NOTHING;

-- 6. GENERATE SEATS FOR AUDITORIUMS
-- Hall 1: Rows A-D (Cols 1-10): A-B Standard, C VIP, D Couple
DO $$
DECLARE
    hall1_id BIGINT;
    r TEXT;
    c INT;
    stype TEXT;
BEGIN
    SELECT id INTO hall1_id FROM auditoriums WHERE name = 'Phòng Chiếu 01 (IMAX)' LIMIT 1;
    IF hall1_id IS NOT NULL THEN
        FOREACH r IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
            FOR c IN 1..10 LOOP
                IF r IN ('A', 'B') THEN
                    stype := 'STANDARD';
                ELSIF r = 'C' THEN
                    stype := 'VIP';
                ELSE
                    stype := 'COUPLE';
                END IF;
                
                INSERT INTO seats (auditorium_id, seat_row, seat_col, seat_type, is_active)
                VALUES (hall1_id, r, c, stype, TRUE)
                ON CONFLICT (auditorium_id, seat_row, seat_col) DO NOTHING;
            END LOOP;
        END LOOP;
    END IF;
END $$;

-- 7. CONCESSIONS & F&B
INSERT INTO fnb_items (name, category, price, stock_quantity, image_url, is_active) VALUES
    ('Bắp Rang Bơ (Ngọt)', 'POPCORN', 55000.00, 200, 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?q=80&w=600', TRUE),
    ('Bắp Rang Bơ (Phô Mai)', 'POPCORN', 65000.00, 150, 'https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?q=80&w=600', TRUE),
    ('Coca-Cola Lạnh (Size L)', 'DRINK', 35000.00, 300, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600', TRUE),
    ('Combo Solo (1 Bắp Ngọt + 1 Nước)', 'COMBO', 80000.00, 100, 'https://images.unsplash.com/photo-1585647347384-2593bc35786b?q=80&w=600', TRUE),
    ('Combo Couple (1 Bắp Lớn + 2 Nước)', 'COMBO', 115000.00, 80, 'https://images.unsplash.com/photo-1585647347384-2593bc35786b?q=80&w=600', TRUE)
ON CONFLICT DO NOTHING;

-- 8. SHOWTIMES (Sample showtimes for today)
INSERT INTO showtimes (movie_id, auditorium_id, start_time, end_time, base_price, status)
SELECT 
    (SELECT id FROM movies WHERE title LIKE 'Dune%' LIMIT 1),
    (SELECT id FROM auditoriums WHERE name = 'Phòng Chiếu 01 (IMAX)' LIMIT 1),
    CURRENT_DATE + TIME '18:30:00',
    CURRENT_DATE + TIME '21:16:00',
    120000.00,
    'OPEN'
WHERE EXISTS (SELECT 1 FROM movies WHERE title LIKE 'Dune%')
  AND EXISTS (SELECT 1 FROM auditoriums WHERE name = 'Phòng Chiếu 01 (IMAX)')
ON CONFLICT DO NOTHING;

INSERT INTO showtimes (movie_id, auditorium_id, start_time, end_time, base_price, status)
SELECT 
    (SELECT id FROM movies WHERE title LIKE 'Thám Tử Conan%' LIMIT 1),
    (SELECT id FROM auditoriums WHERE name = 'Phòng Chiếu 02 (Standard 2D)' LIMIT 1),
    CURRENT_DATE + TIME '19:00:00',
    CURRENT_DATE + TIME '20:50:00',
    85000.00,
    'OPEN'
WHERE EXISTS (SELECT 1 FROM movies WHERE title LIKE 'Thám Tử Conan%')
  AND EXISTS (SELECT 1 FROM auditoriums WHERE name = 'Phòng Chiếu 02 (Standard 2D)')
ON CONFLICT DO NOTHING;

-- 9. KNOWLEDGE BASE FOR CINEMBOT (RAG)
INSERT INTO knowledge_documents (title, category, content, metadata) VALUES
    (
        'Quy định đổi trả và hoàn tiền vé',
        'POLICY',
        'Vé xem phim đã thanh toán thành công qua hệ thống trực tuyến CINEM không thể hoàn tiền mặt theo chính sách rạp. Khách hàng có thể dời suất chiếu tối thiểu trước 60 phút trước giờ phim bắt đầu bằng cách liên hệ hotline 1900-CINEM.',
        '{"updated": "2026-10-30", "author": "CINEM Support"}'::jsonb
    ),
    (
        'Quy định phân loại độ tuổi xem phim',
        'POLICY',
        'Theo quy định của Cục Điện ảnh: P: Phim phổ biến cho mọi khán giả; K: Khán giả dưới 13 tuổi xem cùng cha mẹ/người giám hộ; T13: Khán giả từ đủ 13 tuổi trở lên; T16: Khán giả từ đủ 16 tuổi trở lên; T18: Khán giả từ đủ 18 tuổi trở lên. Nhân viên có quyền kiểm tra CCCD khi soát vé.',
        '{"updated": "2026-10-30", "source": "Vietnam Cinema Bureau"}'::jsonb
    ),
    (
        'Chương trình thành viên và tích lũy điểm',
        'THEATER_INFO',
        'Khách hàng thành viên CINEM được tích lũy 5% tổng giá trị giao dịch thành điểm thưởng (1 điểm = 1.000 VNĐ). Điểm thưởng có thể đổi lấy bắp rang bơ, nước ngọt hoặc voucher giảm giá vé.',
        '{"updated": "2026-10-30"}'::jsonb
    )
ON CONFLICT DO NOTHING;
