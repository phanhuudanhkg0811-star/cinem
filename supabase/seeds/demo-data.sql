-- ====================================================================
-- CINEM CINEMA SYSTEM - MASTER DEMO & SEED DATA (REAL TMDB CATALOG)
-- Seed Script: supabase/seeds/demo-data.sql
-- Description: Real movie catalog fetched from TMDB API (26 hot titles:
--              18 NOW_SHOWING + 8 COMING_SOON) with HD posters/backdrops,
--              official YouTube trailers, naturally varied bilingual reviews
--              (10-22 reviews per showing film: Vietnamese + real TMDB English),
--              dynamic non-overlapping showtimes, concessions & promotions.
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
    (10, 'thutrang@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Lê Thu Trang', '0901122334', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (11, 'khanhlinh@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Phạm Khánh Linh', '0912345678', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (12, 'ducthanh@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Nguyễn Đức Thành', '0913456789', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (13, 'ngocanh@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Bùi Ngọc Ánh', '0914567890', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (14, 'minhkhoa@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Lý Minh Khoa', '0915678901', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (15, 'phuongvy@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Đỗ Phương Vy', '0916789012', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (16, 'tuananh@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Trịnh Tuấn Anh', '0917890123', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (17, 'thanhha@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Ngô Thanh Hà', '0918901234', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (18, 'hoangnam@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Dương Hoàng Nam', '0919012345', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (19, 'myduyen@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Huỳnh Mỹ Duyên', '0931234567', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (20, 'quangvinh@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Phan Quang Vinh', '0932345678', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (21, 'thaonhi@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Vũ Thảo Nhi', '0933456789', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (22, 'anhkhoi@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Tô Anh Khôi', '0934567890', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (23, 'lananh@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Đinh Lan Anh', '0935678901', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (24, 'hieunghia@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Lương Hiếu Nghĩa', '0936789012', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL'),
    (25, 'trucquynh@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Mai Trúc Quỳnh', '0937890123', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL');

SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- --------------------------------------------------------------------
-- 2. LOYALTY ACCOUNTS (CustomerEngagement)
-- --------------------------------------------------------------------
INSERT INTO loyalty_accounts (user_id, current_points, membership_tier) VALUES
    (4, 250, 'GOLD'),
    (5, 120, 'SILVER'),
    (6, 180, 'SILVER'),
    (7, 340, 'GOLD'),
    (8, 95, 'SILVER');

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
-- 4. MOVIES (26 Real TMDB Titles: 18 NOW_SHOWING + 8 COMING_SOON)
-- --------------------------------------------------------------------
INSERT INTO movies (
    id, title, synopsis, duration_minutes, release_date, age_rating,
    poster_url, backdrop_url, trailer_url, director, cast_members,
    language, subtitle, status
) VALUES
    (
        1,
        'The Odyssey',
        'Câu chuyện theo chân Odysseus trong hành trình kéo dài 10 năm trở về nhà sau cuộc chiến thành Troy, nơi ông phải đối mặt với các vị thần, quái vật và vô vàn thử thách, đồng thời nỗ lực đoàn tụ với vợ và giành lại vương quốc của mình.',
        173,
        CURRENT_DATE - INTERVAL '24 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/7876PK6gosE13Uq1B6nRxf7AJLT.jpg',
        'https://image.tmdb.org/t/p/w1280/CB00q3rBf09v8OC0FVNPlBtwmN.jpg',
        'https://www.youtube.com/watch?v=o4s236zGkMM',
        'Christopher Nolan',
        'Matt Damon, Tom Holland, Anne Hathaway, Robert Pattinson, Himesh Patel',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        2,
        'Người Nhện: Khởi Đầu Mới',
        'Không còn Tony Stark, MJ hay Ned kề cận, Peter buộc phải đơn thân độc mã đối diện với phe đối đầu bí ẩn. Tuy nhiên, khi áp lực ngày càng gia tăng, nó kích hoạt một sự biến đổi thể chất bất ngờ, đe dọa chính sự tồn tại của anh. Đồng thời, một chuỗi tội phạm bí ẩn mới xuất hiện, kéo theo một trong những mối đe dọa mạnh mẽ nhất mà Spider-Man từng đối mặt.',
        150,
        CURRENT_DATE - INTERVAL '21 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/wqGZVSCUSXE92WH2zyol2REaqT4.jpg',
        'https://image.tmdb.org/t/p/w1280/subj7knTn4DeS6KS7qI66EQKe9i.jpg',
        'https://www.youtube.com/watch?v=RKev8MVJViU',
        'Destin Daniel Cretton',
        'Tom Holland, Sadie Sink, Tramell Tillman, Zendaya, Jacob Batalon',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        3,
        'Hành Tinh Cát: Phần Hai',
        'Hãy theo chân hành trình của Paul Atreides khi anh ấy cùng với Chani và những người Fremen trên con đường trả thù những kẻ đã âm mưu phá hủy gia đình của anh. Đối diện với sự lựa chọn giữa tình yêu của đời mình và số phận của vũ trụ rộng lớn, Paul phải cố ngăn chặn một tương lai kinh khủng chỉ có anh mới nhìn thấy được.',
        167,
        CURRENT_DATE - INTERVAL '20 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/8QdnKQyZDlN6rBSrfU1V5PctfUu.jpg',
        'https://image.tmdb.org/t/p/w1280/eZ239CUp1d6OryZEBPnO2n87gMG.jpg',
        'https://www.youtube.com/watch?v=U2Qp5pL3ovA',
        'Denis Villeneuve',
        'Timothée Chalamet, Zendaya, Rebecca Ferguson, Javier Bardem, Josh Brolin',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        4,
        'Đấu Trường Sinh Tử: Bình Minh Ngày Chiêu Quân',
        'Trở lại Panem 24 năm trước những sự kiện của Đấu Trường Sinh Tử, câu chuyện bắt đầu vào buổi sáng diễn ra Lễ Chiêu Quân lần thứ 50. Đây cũng là Huyết trường Tứ phân lần thứ hai, nơi một thế hệ vật tế mới bị đẩy vào cuộc chơi sinh tử khắc nghiệt hơn bao giờ hết.',
        159,
        CURRENT_DATE - INTERVAL '18 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/sW8pW5AjNOLaRlhuJcyJ7ID6Mhq.jpg',
        'https://image.tmdb.org/t/p/w1280/aqFZcr2dxSZ2UwWSo1WC6C0rwDf.jpg',
        'https://www.youtube.com/watch?v=Dr060OLTodE',
        'Francis Lawrence',
        'Joseph Zada, Jesse Plemons, Mckenna Grace, Ralph Fiennes, Glenn Close',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        5,
        'Quái Nhân Đất Sét',
        'Bộ phim theo chân hành trình sa ngã kinh hoàng của một diễn viên triển vọng ở Hollywood khi anh dần biến thành một quái vật bị thôi thúc bởi lòng thù hận, qua đó phơi bày sự đánh mất bản ngã và nhân tính, những tàn phá của tình yêu độc hại và mặt tối của tham vọng khoa học.',
        109,
        CURRENT_DATE - INTERVAL '16 days',
        'T18',
        'https://image.tmdb.org/t/p/w500/vyQJ8ER4DYKVrCeraQ1VGQf7Olt.jpg',
        'https://image.tmdb.org/t/p/w1280/egKlexikp6Gty2xgd7TacPnS3oF.jpg',
        'https://www.youtube.com/watch?v=f7jlCqdtwdM',
        'James Watkins',
        'Tom Rhys Harries, Naomi Ackie, Eddie Marsan, Max Minghella, David Dencik',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        6,
        'Wildwood: Lời Tiên Tri Của Khu Rừng',
        'Hành trình tuyệt vọng của một cô bé nhằm cứu em trai sơ sinh mở ra một cuộc phiêu lưu kỳ ảo đầy hiểm nguy trong khu rừng cấm, nơi có những sinh vật huyền bí, đồng minh đáng mến và kẻ thù đáng gờm, với số phận của cả một vương quốc bí ẩn đang bị đe dọa.',
        132,
        CURRENT_DATE - INTERVAL '15 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/hCdObdCGqpChYQS4XeW1bX36h9v.jpg',
        'https://image.tmdb.org/t/p/w1280/sl5NJ1vtyhP9Vr88bB4blULsJYp.jpg',
        'https://www.youtube.com/watch?v=bJQGtSeLPII',
        'Travis Knight',
        'Peyton Elizabeth Lee, Jacob Tremblay, Carey Mulligan, Mahershala Ali, Richard E. Grant',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        7,
        'Vùng Đất Quỷ Dữ',
        'Người chuyển phát nhanh y tế Bryan vô tình thấy mình đang chiến đấu để sinh tồn khi một đêm kinh hoàng định mệnh ập xuống xung quanh anh trong hỗn loạn.',
        94,
        CURRENT_DATE - INTERVAL '14 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/jlFMvLuzjwt7aI1QVtiNVnFHNBe.jpg',
        'https://image.tmdb.org/t/p/w1280/3icyRAqgakNcQn6aDVz9libFmBA.jpg',
        'https://www.youtube.com/watch?v=2flaT7JNc-U',
        'Zach Cregger',
        'Austin Abrams, Zach Cherry, Kali Reis, Paul Walter Hauser, Will Merrick',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        8,
        'Ám Ảnh',
        'Sau khi bẻ gãy "Liễu Ước Nguyện" thần bí để có được người mình thầm yêu, gã si tình rốt cuộc cũng cầu được ước thấy, để rồi kinh hãi nhận ra cái giá tăm tối phía sau lời ước đó.',
        109,
        CURRENT_DATE - INTERVAL '12 days',
        'T18',
        'https://image.tmdb.org/t/p/w500/15qLAM3QM8DoPL9Fps4JOTdqWqt.jpg',
        'https://image.tmdb.org/t/p/w1280/5lTZyuBTNOfawsfPT8Q0cIg6qAF.jpg',
        'https://www.youtube.com/watch?v=gMC8kkwbIQQ',
        'Curry Barker',
        'Michael Johnston, Inde Navarrette, Cooper Tomlinson, Megan Lawless, Andy Richter',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        9,
        'Phim Street Fighter',
        'Lấy bối cảnh năm 1993, Ryu và Ken, hai đấu sĩ từng xa cách bị kéo trở lại chiến đấu khi Chun-Li chiêu mộ họ tham gia giải Chiến Binh Thế Giới đầy khốc liệt. Nhưng đằng sau đó là một âm mưu chết chóc, buộc họ phải đối đầu với nhau và quá khứ của chính mình, nếu không tất cả sẽ CHẤM HẾT! Dưới sự chỉ đạo của đạo diễn Kitao Sakurai, Street Fighter mang những trận chiến game thùng lên màn ảnh rộng với các đòn thế quen thuộc cùng dàn nhân vật được yêu thích.',
        120,
        CURRENT_DATE - INTERVAL '11 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/lnaGK9y2Dw1cwRz8e7X5plvYVdI.jpg',
        'https://image.tmdb.org/t/p/w1280/4ZQoQ5OeTHI2gsKMwRhb6UStG6y.jpg',
        'https://www.youtube.com/watch?v=U6sbm1OaJb8',
        'Kitao Sakurai',
        'Andrew Koji, Noah Centineo, Callina Liang, David Dastmalchian, Andrew Schulz',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        10,
        'Digger',
        'Tom Cruise vào vai Digger Rockwell - Người đàn ông quyền lực nhất thế giới. Khi một thảm họa do chính mình gây ra đang đẩy nhân loại đến bờ vực diệt vong, Digger buộc phải chạy đua với thời gian để chứng minh mình là vị cứu tinh của nhân loại.',
        129,
        CURRENT_DATE - INTERVAL '10 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/ivaJBdvZiq7An27tKA5Ys2FSHsS.jpg',
        'https://image.tmdb.org/t/p/w1280/rrII8v7ExyX9KzyHopW6B9mfrOD.jpg',
        'https://www.youtube.com/watch?v=job8V254NAE',
        'Alejandro G. Iñárritu',
        'Tom Cruise, Riz Ahmed, John Goodman, Sandra Hüller, Michael Stuhlbarg',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        11,
        'Hope: Vùng Tử Địa',
        'Tại Hope Harbor, một ngôi làng hẻo lánh nằm gần khu vực phi quân sự, cảnh sát trưởng Bum-seok đã nhận được tin báo khẩn cấp từ người dân địa phương về sự xuất hiện của một con hổ. Khi cả ngôi làng chìm trong hoảng loạn, Bum-seok ngỡ ngàng khi phát hiện một sự thật nằm ngoài sức tưởng tượng của con người.',
        157,
        CURRENT_DATE - INTERVAL '9 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/yY5GFSFM4eQknenk2oCoC19EeF5.jpg',
        'https://image.tmdb.org/t/p/w1280/qqHFLg90IUSoTmSMpKOOW5RyqN3.jpg',
        'https://www.youtube.com/watch?v=OFaJzL83y0Q',
        'Na Hong-jin',
        'Hwang Jung-min, Jo In-sung, Jung Ho-yeon, Alicia Vikander, Michael Fassbender',
        'Tiếng Hàn',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        12,
        'Ở Nhà Một Mình',
        'Vô tình bị bỏ lại nhà một mình, cậu bé 8 tuổi gan dạ sẵn sàng bảo vệ lãnh địa khi hai tên trộm vụng về nhắm vào nhà cậu.',
        103,
        CURRENT_DATE - INTERVAL '8 days',
        'K',
        'https://image.tmdb.org/t/p/w500/re8CbUb0kcYpAq5kiQy8yMo7xfp.jpg',
        'https://image.tmdb.org/t/p/w1280/ih2xVgeMS8R5WUetYE8Mr9hVTlB.jpg',
        'https://www.youtube.com/watch?v=dzdpqRGA1qc',
        'Chris Columbus',
        'Macaulay Culkin, Joe Pesci, Daniel Stern, John Heard, Roberts Blossom',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        13,
        'Bí Kíp Luyện Cướp',
        'Một băng cướp ngân hàng am hiểu mạng xã hội biến những phi vụ táo tợn thành màn trình diễn gây sốt trên mạng, không biết rằng danh tiếng đang kéo họ vào tầm ngắm của một đặc vụ FBI kỳ cựu và một kỹ sư phần mềm thiên tài. Khi vòng vây siết chặt, nhóm tội phạm vẫn liều lĩnh vượt mọi giới hạn để đánh cược tất cả cho vụ cướp tham vọng nhất.',
        122,
        CURRENT_DATE - INTERVAL '7 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/yrvHDNNHrNyu2MFwks8glrBZ0sx.jpg',
        'https://image.tmdb.org/t/p/w1280/u8pxIGImNTfTFscsBuAxru7HMSF.jpg',
        'https://www.youtube.com/watch?v=MVvWKh336m4',
        'David Leitch',
        'Nicholas Hoult, Zoë Kravitz, Pete Davidson, John C. Reilly, Anna Sawai',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        14,
        'Người Đàn Ông Với Chiếc Túi',
        'Sau khi chiếc túi phép thuật của ông già Noel bị đánh cắp, ông quyết định nhờ đến danh sách những đứa trẻ hư để tìm kiếm tên trộm Vance và giúp ông lấy lại chiếc túi. Cùng với cô con gái Santa, Vance và một nhóm những kẻ lập dị sẽ phải thực hiện phi vụ trộm táo bạo nhất trong đời mình để cứu lấy Giáng Sinh.',
        114,
        CURRENT_DATE - INTERVAL '6 days',
        'K',
        'https://image.tmdb.org/t/p/w500/s5nq2q5tB9N0nUYsZE9LR1BuQw6.jpg',
        'https://image.tmdb.org/t/p/w1280/7SGz2lSS2JC2vIsoyfjX9ubYntD.jpg',
        'https://www.youtube.com/watch?v=PEVkJHLq4rQ',
        'Adam Shankman',
        'Alan Ritchson, Arnold Schwarzenegger, Awkwafina, Michael Cyril Creighton, Liza Koshy',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        15,
        'Cá Voi Nuốt Chửng',
        'Một thợ lặn biển đang tìm kiếm hài cốt của người cha quá cố thì bị một con cá nhà táng dài 80 foot, nặng 60 tấn nuốt chửng, và chỉ còn 1 giờ để thoát ra trước khi cạn oxy. Sau khi gần như buông xuôi mạng sống, chàng trai trẻ bất ngờ tìm lại được lý do để tiếp tục sống ở nơi nguy hiểm và không tưởng nhất.',
        106,
        CURRENT_DATE - INTERVAL '5 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/t644ur9Yj3ypD2r4y82c5GssPj3.jpg',
        'https://image.tmdb.org/t/p/w1280/uCA9Uz9Iq7PxCc21S5cRrjyEn2x.jpg',
        'https://www.youtube.com/watch?v=1dyCLoB0-nA',
        'Brian Duffield',
        'Austin Abrams, Josh Brolin, Elisabeth Shue, John Ortiz, Jane Levy',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        16,
        'Điểm Mù',
        'Từng được tung hô với tham vọng thay đổi thế giới công nghệ, nữ founder này lại trở thành tâm điểm của một vụ lừa đảo đình đám khiến cả thế giới chấn động. Đằng sau lời hứa táo bạo và hình ảnh hào nhoáng ấy che giấu sự thật gì?',
        175,
        CURRENT_DATE - INTERVAL '4 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/fbN5s2RnsPbUVOol8XbPuAeClc3.jpg',
        'https://image.tmdb.org/t/p/w1280/fnIcdPVaO4JAzfLhv8OVEqFK6a7.jpg',
        'https://www.youtube.com/watch?v=IEx8D1Wb__U',
        'Nathan Fielder, Lance Oppenheim',
        'Elizabeth Holmes, Nathan Fielder, Billy Evans, Amanda Seyfried, Christopher Abbott',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        17,
        'Cuộc Chiến Giữa Các Thế Giới',
        'Will Radford — chuyên gia phân tích an ninh mạng hàng đầu của Bộ An ninh Nội địa — chuyên theo dõi các mối đe dọa đến an ninh quốc gia thông qua một chương trình giám sát diện rộng. Nhưng một cuộc tấn công bất ngờ từ một thực thể bí ẩn đã khiến anh bắt đầu nghi ngờ: phải chăng chính phủ đang che giấu điều gì đó… không chỉ với anh mà với toàn thế giới?',
        91,
        CURRENT_DATE - INTERVAL '3 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/3e6GQvCA9hguxqfqA75BDvG7Vvp.jpg',
        'https://image.tmdb.org/t/p/w1280/iZLqwEwUViJdSkGVjePGhxYzbDb.jpg',
        'https://www.youtube.com/watch?v=d9erkpdh5o0',
        'Rich Lee',
        'Ice Cube, Eva Longoria, Clark Gregg, Iman Benson, Henry Hunter Hall',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        18,
        'Rosetta',
        '17 tuổi và sống chật vật cùng người mẹ nghiện rượu trong khu nhà lưu động, Rosetta ở trong một cuộc chiến sinh tồn để giữ được công việc của mình, như để không trượt vào vực thẳm của những số phận xung quanh. Máy quay cầm tay của anh em Dardenne gần như theo sát nhân vật chính suốt bộ phim, từ chối mọi khoảng lùi của sự thương hại hay phán xét, buộc người xem cảm nhận trực tiếp các diễn tiến nội tâm của Rosetta.  ‘Một kiệt tác khép lại thế kỷ 20 và mở ra thế kỷ 21 - một tác phẩm mà nội dung tôn giáo và tâm linh đã vượt lên trên bối cảnh xã hội đầy bất ổn.’ (Tran Anh Hung)',
        95,
        CURRENT_DATE - INTERVAL '2 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/zdWX3mNm9rzEU9f363y0NPehFrS.jpg',
        'https://image.tmdb.org/t/p/w1280/1ZBPashbl6CQ3IhfbM38A67tNnj.jpg',
        'https://www.youtube.com/watch?v=woN2P4r65oA',
        'Luc Dardenne, Jean-Pierre Dardenne',
        'Émilie Dequenne, Olivier Gourmet, Fabrizio Rongione, Anne Yernaux, Bernard Marbaix',
        'Tiếng Pháp',
        'Phụ đề Tiếng Việt',
        'NOW_SHOWING'
    ),
    (
        19,
        'Avengers: Ngày Tận Thế',
        'Avengers: Doomsday theo chân những người hùng được yêu mến đến từ ba vũ trụ khác nhau, khi họ bị cuốn vào một hành trình va chạm sinh tử và phải đối mặt với một mối đe dọa mang tính sống còn chưa từng có trong lịch sử.',
        165,
        CURRENT_DATE + INTERVAL '4 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/inryWtGNy6AYmZgV8qhMF1F9YUY.jpg',
        'https://image.tmdb.org/t/p/w1280/tXNt66khUBZcusc22INKCeGRr4l.jpg',
        'https://www.youtube.com/watch?v=msxsRECi7F8',
        'Joe Russo, Anthony Russo',
        'Robert Downey Jr., Chris Evans, Chris Hemsworth, Pedro Pascal, Paul Rudd',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'COMING_SOON'
    ),
    (
        20,
        'Dune: Hành Tinh Cát - Phần Ba',
        'Lấy bối cảnh gần hai thập kỷ sau khi Paul Atreides nắm quyền kiểm soát Đế chế, giờ đây, khi đã trở thành một Hoàng đế tàn nhẫn, Paul phải đối mặt với những hậu quả từ chính sự cai trị của mình. Những đồng minh cũ trở lại, những mối đe dọa mới trỗi dậy, và cả sự phản bội luôn lẩn khuất trong bóng tối. Bị ám ảnh bởi viễn cảnh Đế chế sụp đổ cùng sự trở lại của một người anh từng yêu thương, Paul bị cuốn vào một âm mưu hủy diệt - mà trung tâm của bí mật ấy lại chính là Chani. Cuộc nổi dậy dần nhen nhóm, những kẻ thù ngày một áp sát. Chính lúc này đây, Paul sẽ phải đối diện với cái giá thực sự của quyền lực, đánh đổi bằng định mệnh của những người quan trọng nhất cuộc đời anh.',
        150,
        CURRENT_DATE + INTERVAL '7 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/dsxmCGa2gxxtHO20G3T6W5OgcXE.jpg',
        'https://image.tmdb.org/t/p/w1280/Ab0xvjvnZIbqKUItfX08jf1qH17.jpg',
        'https://www.youtube.com/watch?v=mWjLTxrXsxk',
        'Denis Villeneuve',
        'Timothée Chalamet, Zendaya, Jason Momoa, Florence Pugh, Rebecca Ferguson',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'COMING_SOON'
    ),
    (
        21,
        'Look Back: Liệu Ta Có Dám Nhìn Lại',
        'Câu chuyện kể về Fujino, nữ sinh năng động, được nhiều người yêu mến, và Kyomoto, cô gái sống khép kín với chứng lo âu xã hội nghiêm trọng. Cả hai có chung niềm đam mê sáng tác manga, dù ban đầu Fujino ganh tị với tài năng hội họa thiên bẩm của Kyomoto. Từ những trang truyện đầu tiên, họ dần trở nên thân thiết, cùng chia sẻ ước mơ và vượt qua những thử thách trên hành trình sáng tạo. Bộ phim khắc họa tình bạn sâu sắc giữa hai cô gái, đồng thời tái hiện quá trình trưởng thành và những thay đổi trong cuộc sống của họ.',
        100,
        CURRENT_DATE + INTERVAL '11 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/dPw373ge6dm9b579yzIHKLc0LK2.jpg',
        'https://image.tmdb.org/t/p/w1280/ceOdqFmZy5kKImbGThuDHuifGpm.jpg',
        'https://www.youtube.com/watch?v=DeIUm7m_4q4',
        'Kore-eda Hirokazu',
        'Deguchi Natsuki, Makita Aju, Nanase Furi, Okada Rikka, Suda Masaki',
        'Tiếng Nhật',
        'Phụ đề Tiếng Việt',
        'COMING_SOON'
    ),
    (
        22,
        'Phim Angry Birds 3',
        'Red phải đối mặt với thử thách lớn nhất từ ​​trước đến nay: làm cha… trong khi vẫn phải giải cứu thế giới.',
        96,
        CURRENT_DATE + INTERVAL '14 days',
        'K',
        'https://image.tmdb.org/t/p/w500/v8U7j1tHZviaZnDRVHpJdppFNtC.jpg',
        'https://image.tmdb.org/t/p/w1280/ieAytQ8YcWEZGQpbBy7vHVddwd.jpg',
        'https://www.youtube.com/watch?v=FjYzudbOzlY',
        'John Rice',
        'Jason Sudeikis, Josh Gad, Danny McBride, Rachel Bloom, Emma Myers',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'COMING_SOON'
    ),
    (
        23,
        'Ma Sói',
        'Lấy bối cảnh nước Anh thế kỷ XIII, câu chuyện xoay quanh một ngôi làng hẻo lánh bị một sinh vật bí ẩn săn đuổi. Khi các vụ tấn công ngày càng gia tăng, những truyền thuyết dân gian cổ xưa và mê tín dị đoan dần hòa lẫn vào hiện thực kinh hoàng. Dù chi tiết cốt truyện vẫn được giữ kín, bộ phim hứa hẹn mang đến một góc nhìn lịch sử u ám và chân thực về huyền thoại người sói.',
        120,
        CURRENT_DATE + INTERVAL '18 days',
        'T16',
        'https://image.tmdb.org/t/p/w500/ksKaaiIJT3rWGcGtjwrokPolK9U.jpg',
        'https://image.tmdb.org/t/p/w1280/jmW9NkzbpI9vhyxJU2x644Nj7VU.jpg',
        'https://www.youtube.com/watch?v=CL1EFACsWag',
        'Robert Eggers',
        'Aaron Taylor-Johnson, Lily-Rose Depp, Willem Dafoe, Vidal Arzoni, Bodhi Rae Breathnach',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'COMING_SOON'
    ),
    (
        24,
        'Con Lắc Ma Quái',
        'Patrick và Abigail tìm đến một khu trị liệu biệt lập ở New Mexico với hy vọng hàn gắn những rạn nứt trong lòng. Nhưng khi Abigail dần bị cuốn vào sức ảnh hưởng của người dẫn dắt nơi đây, Patrick bắt đầu nghi ngờ liệu những nghi thức chữa lành kia thật sự cứu rỗi con người hay đang che giấu một sự thật kinh hoàng.',
        109,
        CURRENT_DATE + INTERVAL '22 days',
        'T18',
        'https://image.tmdb.org/t/p/w500/zspiaAnb9UPvmo3q1tPbqNSR0NI.jpg',
        'https://image.tmdb.org/t/p/w1280/zD8AaOuVE0YCXixuTztxsWnIGfM.jpg',
        'https://www.youtube.com/watch?v=0z9o6EP6wvw',
        'Mark Heyman',
        'Joseph Gordon-Levitt, Phoebe Dynevor, Jena Malone, Norman Reedus, Jacki Weaver',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'COMING_SOON'
    ),
    (
        25,
        'Nhân Tạo',
        'Lấy bối cảnh trong thế giới trí tuệ nhân tạo, bộ phim hài chính kịch xoay quanh giai đoạn hỗn loạn năm 2023, khi Sam Altman bị sa thải rồi được đưa trở lại chỉ sau vài ngày. Phía sau cuộc biến động tưởng như nội bộ ấy là màn va chạm giữa quyền lực, tham vọng và tương lai của công nghệ đang làm cả thế giới thay đổi.',
        141,
        CURRENT_DATE + INTERVAL '26 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/zxsXhi17ItiLakD3mDFgU1C6SFf.jpg',
        'https://image.tmdb.org/t/p/w1280/ovHvZm64SPWJyE3xbEFfDsFmaR8.jpg',
        'https://www.youtube.com/watch?v=kHU6xA3l_Fw',
        'Luca Guadagnino',
        'Andrew Garfield, Yura Borisov, Jason Schwartzman, Cooper Koch, Cooper Hoffman',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'COMING_SOON'
    ),
    (
        26,
        'Lượt Chọn Sau Cùng: Câu Chuyện John Tuggle',
        'Câu chuyện có thật về John Tuggle, cầu thủ được gọi bằng biệt danh “Mr. Irrelevant” sau khi trở thành lựa chọn cuối cùng ở vòng cuối của kỳ tuyển chọn NFL năm 1983. Từ vị trí tưởng như bị lãng quên, hành trình của anh trở thành câu chuyện về nghị lực, phẩm giá và khát khao chứng minh giá trị của chính mình.',
        125,
        CURRENT_DATE + INTERVAL '32 days',
        'T13',
        'https://image.tmdb.org/t/p/w500/v9xESDLVKXw9CqzbzA7MNWs1ROT.jpg',
        'https://image.tmdb.org/t/p/w1280/xhQsgJwT9vSLsqNWQCqKEgx6A1G.jpg',
        'https://www.youtube.com/watch?v=5DddMUVQ5xQ',
        'Jonathan Levine',
        'David Corenswet, Isabel May, Michael Shannon, David Krumholtz, Greg Hatton',
        'Tiếng Anh',
        'Phụ đề Tiếng Việt',
        'COMING_SOON'
    );

SELECT setval('movies_id_seq', (SELECT MAX(id) FROM movies));

-- --------------------------------------------------------------------
-- 5. MOVIE - GENRE MAPPINGS
-- --------------------------------------------------------------------
INSERT INTO movie_genres (movie_id, genre_id) VALUES
    (1, 8), (1, 1), (2, 2), (2, 1), (2, 8), (3, 2),
    (3, 8), (4, 2), (4, 1), (4, 8), (5, 4), (5, 9),
    (5, 2), (6, 3), (6, 8), (7, 4), (7, 2), (7, 8),
    (8, 4), (8, 9), (9, 1), (9, 8), (10, 6), (10, 7),
    (11, 2), (11, 9), (11, 1), (12, 6), (12, 10), (13, 1),
    (13, 9), (14, 10), (14, 6), (14, 1), (15, 9), (16, 1),
    (17, 2), (17, 9), (18, 7), (19, 2), (19, 1), (19, 8),
    (20, 2), (20, 8), (21, 7), (22, 8), (22, 3), (22, 6),
    (23, 4), (24, 4), (24, 9), (25, 7), (25, 6), (26, 7);

-- --------------------------------------------------------------------
-- 6. MOVIE AI REVIEW SUMMARIES (Initial Seed for Top Titles; UC07 refreshes dynamically)
-- --------------------------------------------------------------------
INSERT INTO review_ai_summaries (movie_id, summary_text, pros_cons_json, total_analyzed_reviews) VALUES
    (
        1,
        'The Odyssey nhận được nhiều lời khen cho quy mô sử thi hoành tráng của Christopher Nolan, hình ảnh 70mm IMAX và âm thanh choáng ngợp, dù một số khán giả nhận xét thời lượng 173 phút khá dài.',
        '{"pros": ["Đại cảnh biển và hình ảnh IMAX 70mm mãn nhãn", "Âm thanh vòm và nhạc nền dồn dập cuốn hút", "Diễn xuất cảm xúc của Matt Damon và Anne Hathaway"], "cons": ["Thời lượng 173 phút khá dài", "Nửa đầu nhiều nhân vật thần thoại cần tập trung theo dõi"]}'::jsonb,
        22
    ),
    (
        2,
        'Người Nhện: Khởi Đầu Mới được đánh giá là phần phim trưởng thành và giàu cảm xúc nhất của Tom Holland, nổi bật ở hành động cận chiến đường phố và chiều sâu nhân vật, dù một vài ý kiến cho rằng phần đầu hơi chậm.',
        '{"pros": ["Câu chuyện Peter Parker giàu chiều sâu và cảm xúc", "Hành động đường phố mượt mà, mãn nhãn", "Chemistry tươi mới giữa Tom Holland và Sadie Sink"], "cons": ["Nhịp mở đầu hơi chậm khi thiết lập bối cảnh mới", "Phản diện chính có thể được khai thác sâu hơn"]}'::jsonb,
        21
    ),
    (
        3,
        'Hành Tinh Cát: Phần Hai nhận được đánh giá áp đảo về độ choáng ngợp hình ảnh IMAX, nhạc nền Hans Zimmer và trường đoạn sa mạc Arrakis đỉnh cao, xứng đáng ra rạp xem lại trước khi Phần Ba khởi chiếu.',
        '{"pros": ["Kỹ xảo và quay phim sa mạc Arrakis chuẩn kiệt tác", "Nhạc nền Hans Zimmer và âm thanh vòm bùng nổ", "Diễn xuất thăng hoa của dàn sao chính phụ"], "cons": ["Thời lượng 167 phút dài với khán giả thích phim nhanh"]}'::jsonb,
        20
    );

-- --------------------------------------------------------------------
-- 7. SCREENING ROOMS & PHYSICAL SEATS (TheaterCatalog)
-- --------------------------------------------------------------------
INSERT INTO screening_rooms (id, name, room_type, total_seats, status) VALUES
    (1, 'Phòng Chiếu 01 (IMAX)', 'ROOM_IMAX', 40, 'ACTIVE'),
    (2, 'Phòng Chiếu 02 (Standard 2D)', 'ROOM_2D', 30, 'ACTIVE'),
    (3, 'Phòng Chiếu 03 (Gold Class 3D)', 'ROOM_3D', 24, 'ACTIVE'),
    (4, 'Phòng Chiếu 04 (Standard 2D)', 'ROOM_2D', 30, 'ACTIVE'),
    (5, 'Phòng Chiếu 05 (Gold Class 3D)', 'ROOM_3D', 24, 'ACTIVE'),
    (6, 'Phòng Chiếu 06 (IMAX 02)', 'ROOM_IMAX', 40, 'ACTIVE');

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

-- Room 4: 30 seats (A, B Standard; C VIP)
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
            VALUES (4, r, c, scode, stype, TRUE);
        END LOOP;
    END LOOP;
END $$;

-- Room 5: 24 seats (A, B VIP; C Sweetbox)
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
            VALUES (5, r, c, scode, stype, TRUE);
        END LOOP;
    END LOOP;
END $$;

-- Room 6: 40 seats (A, B Standard; C VIP; D Sweetbox)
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
            VALUES (6, r, c, scode, stype, TRUE);
        END LOOP;
    END LOOP;
END $$;

-- --------------------------------------------------------------------
-- 8. SHOWTIMES (Dynamic Non-Overlapping Schedule Across All 18 NOW_SHOWING Movies)
--   - TODAY (d = 0):
--       * Before 08:55 VN time (e.g., morning before 09:00 defense): opens 6 movies at
--         exact 09:10 (Rooms 1 & 4), 09:20 (Rooms 2 & 5), 09:30 (Rooms 3 & 6).
--       * From 08:55 onwards (any time of day you re-seed for demo/recording): opens
--         6 immediate demo showtimes at +15m, +20m, +25m, +30m, +45m, +60m after NOW()
--         (rounded to 5-min boundary) so live booking & QR check-in (-30/+20m) always work.
--       * Preserves IDs 1..6 on Rooms 1..3 for UC09/UC15 demo orders/tickets.
--   - NEXT 6 DAYS (d = 1..6, Asia/Ho_Chi_Minh):
--       * Every day opens with 6 movies at exact 09:10, 09:20, 09:30 across 6 rooms.
--   - Strictly non-overlapping slots (>= 20m turnaround buffer) rotating all 18 movies.
-- --------------------------------------------------------------------
DO $$
DECLARE
    vn_now TIMESTAMP := NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh';
    vn_today DATE := vn_now::DATE;
    base_now TIMESTAMPTZ := date_trunc('hour', NOW())
        + INTERVAL '5 minutes' * CEIL(EXTRACT(MINUTE FROM NOW()) / 5.0);
    use_relative_today BOOLEAN := vn_now::TIME >= TIME '08:55:00';
    d INT;
    target_date DATE;
    next_id BIGINT := 7;
    assigned_id BIGINT;
    m_dur INT;
    r_id INT;
    r_price INT;
    slot_cursor TIMESTAMPTZ;
    day_end TIMESTAMPTZ;
    slot_idx INT;
    min_slots INT;
    chosen_movie BIGINT;
BEGIN
    FOR d IN 0..6 LOOP
        target_date := vn_today + d;
        day_end := (target_date + TIME '22:45:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';

        FOR r_id IN 1..6 LOOP
            IF r_id = 1 THEN
                r_price := 120000;
                slot_cursor := CASE WHEN d = 0 AND use_relative_today
                    THEN base_now + INTERVAL '15 minutes'
                    ELSE (target_date + TIME '09:10:00') AT TIME ZONE 'Asia/Ho_Chi_Minh' END;
            ELSIF r_id = 2 THEN
                r_price := 90000;
                slot_cursor := CASE WHEN d = 0 AND use_relative_today
                    THEN base_now + INTERVAL '25 minutes'
                    ELSE (target_date + TIME '09:20:00') AT TIME ZONE 'Asia/Ho_Chi_Minh' END;
            ELSIF r_id = 3 THEN
                r_price := 110000;
                slot_cursor := CASE WHEN d = 0 AND use_relative_today
                    THEN base_now + INTERVAL '45 minutes'
                    ELSE (target_date + TIME '09:30:00') AT TIME ZONE 'Asia/Ho_Chi_Minh' END;
            ELSIF r_id = 4 THEN
                r_price := 90000;
                slot_cursor := CASE WHEN d = 0 AND use_relative_today
                    THEN base_now + INTERVAL '20 minutes'
                    ELSE (target_date + TIME '09:10:00') AT TIME ZONE 'Asia/Ho_Chi_Minh' END;
            ELSIF r_id = 5 THEN
                r_price := 110000;
                slot_cursor := CASE WHEN d = 0 AND use_relative_today
                    THEN base_now + INTERVAL '30 minutes'
                    ELSE (target_date + TIME '09:20:00') AT TIME ZONE 'Asia/Ho_Chi_Minh' END;
            ELSE
                r_price := 120000;
                slot_cursor := CASE WHEN d = 0 AND use_relative_today
                    THEN base_now + INTERVAL '60 minutes'
                    ELSE (target_date + TIME '09:30:00') AT TIME ZONE 'Asia/Ho_Chi_Minh' END;
            END IF;

            -- On Today (d = 0), guarantee Rooms 1..3 emit >= 2 slots (preserving IDs 1..6)
            -- and Rooms 4..6 emit >= 1 immediate demo slot even when seeded late at night.
            min_slots := CASE
                WHEN d = 0 AND r_id <= 3 THEN 2
                WHEN d = 0 THEN 1
                ELSE 0
            END;

            slot_idx := 0;
            WHILE (slot_cursor <= day_end OR slot_idx < min_slots) AND slot_idx < 5 LOOP
                -- Preserve Today's IDs 1..6 on Rooms 1..3 for UC09/UC15 demo orders/tickets
                IF d = 0 AND r_id = 1 AND slot_idx = 0 THEN
                    assigned_id := 1; chosen_movie := 1;
                ELSIF d = 0 AND r_id = 2 AND slot_idx = 0 THEN
                    assigned_id := 2; chosen_movie := 2;
                ELSIF d = 0 AND r_id = 3 AND slot_idx = 0 THEN
                    assigned_id := 3; chosen_movie := 5;
                ELSIF d = 0 AND r_id = 1 AND slot_idx = 1 THEN
                    assigned_id := 4; chosen_movie := 3;
                ELSIF d = 0 AND r_id = 3 AND slot_idx = 1 THEN
                    assigned_id := 5; chosen_movie := 6;
                ELSIF d = 0 AND r_id = 2 AND slot_idx = 1 THEN
                    assigned_id := 6; chosen_movie := 4;
                ELSIF d = 0 AND r_id = 4 AND slot_idx = 0 THEN
                    assigned_id := next_id; next_id := next_id + 1; chosen_movie := 3;
                ELSIF d = 0 AND r_id = 5 AND slot_idx = 0 THEN
                    assigned_id := next_id; next_id := next_id + 1; chosen_movie := 4;
                ELSIF d = 0 AND r_id = 6 AND slot_idx = 0 THEN
                    assigned_id := next_id; next_id := next_id + 1; chosen_movie := 6;
                ELSE
                    assigned_id := next_id;
                    next_id := next_id + 1;
                    chosen_movie := (((d * 7) + ((r_id - 1) * 3) + (slot_idx * 4)) % 18) + 1;
                END IF;

                SELECT duration_minutes INTO m_dur FROM movies WHERE id = chosen_movie;

                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (
                    assigned_id,
                    chosen_movie,
                    r_id,
                    slot_cursor,
                    slot_cursor + make_interval(mins => m_dur),
                    r_price,
                    'OPEN_BOOKING'
                );

                slot_idx := slot_idx + 1;
                -- Step by >= 20 min turnaround buffer rounded up to 5-min boundary
                slot_cursor := slot_cursor + make_interval(mins => (((m_dur + 24) / 5) * 5));
            END LOOP;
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
-- 11.1 LANDING PAGE HERO SLIDES (Synced with Real TMDB Movies & Promotions)
-- --------------------------------------------------------------------
INSERT INTO landing_hero_slides (id, kind, slide_type, movie_id, coupon_id, display_order, is_active) VALUES
    (1, 'Siêu phẩm IMAX tuần này', 'MOVIE', 1, NULL, 1, TRUE),
    (2, 'Ưu đãi Black Friday', 'PROMOTION', NULL, 4, 2, TRUE),
    (3, 'Bom tấn đang chiếu', 'MOVIE', 2, NULL, 3, TRUE),
    (4, 'Đang chiếu cực hot', 'MOVIE', 3, NULL, 4, TRUE),
    (5, 'Ưu đãi Giáng sinh', 'PROMOTION', NULL, 5, 5, TRUE),
    (6, 'Bom tấn sắp chiếu', 'MOVIE', 19, NULL, 6, TRUE),
    (7, 'Sắp khởi chiếu', 'MOVIE', 20, NULL, 7, TRUE);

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
    ('a0000000-0000-0000-0000-000000000001', 'TCK-DEMO-001', 1, 1, 1, 'A01', 120000, 'QR-PAYLOAD-001', 'HMAC-SIG-001', 'CHECKED_IN', NOW() - INTERVAL '90 minutes', 3),
    ('a0000000-0000-0000-0000-000000000002', 'TCK-DEMO-002', 2, 6, 41, 'A01', 90000, 'QR-PAYLOAD-002', 'HMAC-SIG-002', 'CHECKED_IN', NOW() - INTERVAL '23 hours', 3),
    ('a0000000-0000-0000-0000-000000000003', 'TCK-DEMO-003', 3, 1, 2, 'A02', 120000, 'QR-PAYLOAD-003', 'HMAC-SIG-003', 'CHECKED_IN', NOW() - INTERVAL '2 hours', 3)
ON CONFLICT (ticket_code) DO NOTHING;

-- --------------------------------------------------------------------
-- 14. SEED MOVIE REVIEWS & RATING STATS (Naturally Varied 10-22 Reviews/Movie)
-- --------------------------------------------------------------------
INSERT INTO movie_reviews (id, movie_id, user_id, rating_stars, review_text, is_verified_buyer, sentiment_score, created_at)
VALUES
    (1, 1, 9, 5, 'Siêu phẩm sử thi đúng chất Christopher Nolan! Xem bản IMAX Laser tại Cinem choáng ngợp từ đại cảnh biển Aegean đến trường đoạn đối đầu quái vật biển. Matt Damon và Tom Holland phối hợp cực kỳ ăn ý.', TRUE, 0.96, NOW() - INTERVAL '5 hours'),
    (2, 1, 10, 5, 'Âm thanh vòm và phần nhạc nền dồn dập khiến gần 3 tiếng phim trôi qua lúc nào không hay. Cảm giác xem sử thi Homer trên màn ảnh lớn thực sự khác biệt hoàn toàn.', TRUE, 0.93, NOW() - INTERVAL '10 hours'),
    (3, 1, 11, 2, 'Monty Python couldn''t improve on this. Suffice to say, someone doesn''t know their classical Greek history/mythology too well. They have excavated remains from the site of Troy and undertaken facial recreations. Would it surprise anyone to know they look Greek? Would it surprise anyone, too, to know the main figures of Homer''s work, are described clearly, as Greek?', TRUE, 0.63, NOW() - INTERVAL '15 hours'),
    (4, 1, 12, 4, 'Hình ảnh quay phim 10/10, phục trang và bối cảnh Hy Lạp cổ đại quá kỳ công. Trừ nhẹ 1 sao vì nửa đầu hơi nhiều nhân vật nên ai chưa rõ thần thoại Hy Lạp sẽ cần tập trung kỹ.', TRUE, 0.84, NOW() - INTERVAL '20 hours'),
    (5, 1, 13, 5, 'Đoạn kết Odysseus trở về Ithaca đầy cảm xúc và lắng đọng, Anne Hathaway diễn vai Penelope quá xuất thần. Xứng đáng là phim đáng ra rạp nhất năm nay.', TRUE, 0.91, NOW() - INTERVAL '25 hours'),
    (6, 1, 14, 5, 'THE ODYSSEY is a maximalist, deeply faithful adaptation of Homer''s poem that somehow ends on a quiet, contemplative note despite everything it throws at you along the way. Completely unafraid of its own scale and scope, it''s ten years of war, myth, and horror (!) woven into the story so tightly that the whole thing paradoxically feels more grounded, not less.', TRUE, 0.94, NOW() - INTERVAL '30 hours'),
    (7, 1, 15, 4, 'Nhịp phim chắc tay, nhiều pha hành động đại cảnh rất thật không bị lạm dụng CGI. Ghế VIP phòng IMAX ở rạp ngồi gần 3 tiếng vẫn cực kỳ thoải mái.', TRUE, 0.80, NOW() - INTERVAL '35 hours'),
    (8, 1, 16, 3, 'Kỹ thuật làm phim và âm thanh đỉnh cao không bàn cãi, nhưng thời lượng 173 phút hơi nặng đô với khán giả thích giải trí nhẹ nhàng.', TRUE, 0.62, NOW() - INTERVAL '40 hours'),
    (9, 1, 17, 4, 'This has to be the best movie theater experience I’ve ever had. I unfortunately couldn’t see it in 70MM IMAX as Houston doesn’t have one and didn’t want to drive to San Antonio. I watched it in standard IMAX at Regal Lonestar 12 minutes from home. I’m a Nolan fan but not everything he’s done has been great. The passing in this movie is amazing.', TRUE, 0.84, NOW() - INTERVAL '45 hours'),
    (10, 1, 18, 5, 'Cảnh vượt eo biển có tiếng hát Siren làm mình nổi hết da gà nhờ hệ thống loa phòng IMAX. Nolan thực sự biến thần thoại cổ đại thành điện ảnh sống động.', TRUE, 0.94, NOW() - INTERVAL '50 hours'),
    (11, 1, 19, 4, 'Robert Pattinson xuất hiện cực cuốn ở tuyến phụ, màu phim quay bằng phim nhựa 70mm có chiều sâu và độ chân thực không chê vào đâu được.', TRUE, 0.86, NOW() - INTERVAL '55 hours'),
    (12, 1, 20, 4, 'ABSOLUTE trash of a movie, goes against all ethos and morals in filming, it takes way identity and places people of new world order agenda. Very poor adaptation of homer. Matt with his daughters and wife should spend time in India for the next pandemic, instead of Ireland.', TRUE, 0.84, NOW() - INTERVAL '60 hours'),
    (13, 1, 21, 5, 'Xem xong vẫn còn dư âm mãi về hành trình 10 năm trở về nhà. Đây là kiểu phim bắt buộc phải xem ngoài rạp chứ xem màn hình nhỏ sẽ mất phân nửa cái hay.', TRUE, 0.90, NOW() - INTERVAL '65 hours'),
    (14, 1, 22, 4, 'Kịch bản trung thành với tinh thần sử thi gốc, tiết tấu nghiêm túc và hoành tráng. Ai thích Oppenheimer hay Interstellar chắc chắn sẽ mê.', TRUE, 0.78, NOW() - INTERVAL '70 hours'),
    (15, 1, 23, 4, 'As one of the 2026 summer movie season’s most anticipated releases, writer-director Christopher Nolan’s screen adaptation of Homer’s literary epic, The Odyssey, has generated more than its share of reactions and for a variety of reasons. So I’ll come right to the point on my view of this release: I liked it, but I didn’t love it.', TRUE, 0.84, NOW() - INTERVAL '75 hours'),
    (16, 1, 24, 5, 'Từ ánh sáng bình minh trên biển đến cảnh thủy chiến đều đẹp như tranh sơn dầu. Đặt ghế giữa hàng C phòng 1 xem bao đã mắt!', TRUE, 0.92, NOW() - INTERVAL '80 hours'),
    (17, 1, 25, 4, 'Trường đoạn đối đầu Cyclops kịch tính đến nghẹt thở. Một vài đoạn chuyển cảnh thời gian hơi nhanh nhưng tổng thể cực kỳ ấn tượng.', TRUE, 0.82, NOW() - INTERVAL '85 hours'),
    (18, 1, 4, 5, 'Homer''s epic has endured for thousands of years, and Nolan''s adaptation reminds you exactly why. The dialogue is lean and purposeful, he trusts the audience completely, and every setpiece — Cyclops, Sirens, Ithaca''s reckoning — builds to a stunning finish. Superb acting, cinematography, and seeing it in IMAX just adds to everything that makes it epic. The year''s best film, full stop.', TRUE, 0.94, NOW() - INTERVAL '90 hours'),
    (19, 1, 5, 4, 'With a production design worthy of Sir Ridley Scott, Christopher Nolan takes us into antiquity for his take on the second instalment of Homer''s Trojan War stories.', TRUE, 0.84, NOW() - INTERVAL '95 hours'),
    (20, 1, 6, 4, 'An amazingly ambitious effort that mostly pays off. Solid acting, great production values, and an effective reuse by Nolan of plot elements and characters from Homer''s epic to tell a story for the modern audience. I have no regrets having paid for theater tickets to have seen this. A more detailed look here', TRUE, 0.84, NOW() - INTERVAL '100 hours'),
    (21, 1, 7, 2, 'Laughably bad. The funniest part, albeit unintentional, was when travis scott did his black ''slam poetry'' attempt. I heard several people in the audience start giggling. It was the part of the film that I''ll always remember. I bet a thousand memes will live on in history thanks to this POS movie. Acting was bad except for Pattinson.', TRUE, 0.63, NOW() - INTERVAL '105 hours'),
    (22, 1, 8, 4, 'only One word " Masterpiece " every department at its finest Direction top notch screenplay top notch Music and Background Tracks Top notch cinematography top notch totally a typical Nolan''s film', TRUE, 0.84, NOW() - INTERVAL '110 hours'),
    (23, 2, 14, 5, 'Phần Spider-Man trưởng thành và cảm xúc nhất của Tom Holland từ trước đến giờ! Cảnh Peter một mình chống chọi giữa New York khi không còn ai nhớ tới mình thật sự rất thấm.', TRUE, 0.95, NOW() - INTERVAL '7 hours'),
    (24, 2, 15, 5, 'Hành động cận chiến đường phố siêu mượt, đúng phong cách đạo diễn Destin Daniel Cretton. Sadie Sink xuất hiện cực cuốn và tạo được chemistry mới mẻ với Tom Holland.', TRUE, 0.92, NOW() - INTERVAL '12 hours'),
    (25, 2, 16, 4, 'SPIDER-MAN: BRAND NEW DAY had every excuse to become a bloated victory lap for the MCU’s biggest names, and instead it turns out to be the most emotionally mature, personal Peter Parker story we’ve gotten yet — one that treats its sprawling cast as tools in service of a single, aching question about isolation, identity, and what it costs to keep pretending you don’t need anyone.', TRUE, 0.84, NOW() - INTERVAL '17 hours'),
    (26, 2, 17, 4, 'Phim cân bằng tốt giữa các màn đu tơ mãn nhãn và chiều sâu tâm lý của Peter Parker. Đoạn cao trào cuối phim âm thanh bùng nổ nghe sướng tai lắm.', TRUE, 0.85, NOW() - INTERVAL '22 hours'),
    (27, 2, 18, 5, 'Fan Người Nhện đi xem là mê liền! Không còn cảm giác bị nhồi nhét đa vũ trụ quá đà mà tập trung trọn vẹn vào câu chuyện của Peter. Rất đáng tiền vé!', TRUE, 0.90, NOW() - INTERVAL '27 hours'),
    (28, 2, 19, 2, 'The name "Brand New Day" is very much a misnomer, there is nothing new in this film, you''ve seen it all before. The film REALLY drags, is boring and I zoned out multiple times, the film didn''t hold my attention at all. It feels like its twice the length of its runtime it goes on, and on, and on, and on.', TRUE, 0.63, NOW() - INTERVAL '32 hours'),
    (29, 2, 20, 4, 'Kỹ xảo sắc nét, nhịp phim nửa sau dồn dập nghẹt thở. Một vài đoạn đầu hơi chậm để thiết lập bối cảnh mới nhưng tổng thể vẫn cực kỳ cuốn.', TRUE, 0.82, NOW() - INTERVAL '37 hours'),
    (30, 2, 21, 4, 'Xem suất tối phòng IMAX cùng nhóm bạn, cả rạp vỗ tay rần rần ở đoạn cameo bất ngờ cuối phim. Nhớ ngồi lại xem hết after-credit nha mọi người!', TRUE, 0.78, NOW() - INTERVAL '42 hours'),
    (31, 2, 22, 3, 'When I watch a movie, I expect to be entertained, enlightened and/or informed (not necessarily in that order or all at once). But what I don’t want is to be treated like a marketing prospect. And that, unfortunately, is one of the problems with many of the releases in the Marvel Universe, including this latest installment in the Spider-Man franchise.', TRUE, 0.73, NOW() - INTERVAL '47 hours'),
    (32, 2, 23, 5, 'Biên đạo võ thuật quá đẹp mắt, các pha đánh nhau trong con hẻm và trên nóc tàu điện ngầm cảm giác có lực hơn hẳn các phần trước.', TRUE, 0.93, NOW() - INTERVAL '52 hours'),
    (33, 2, 24, 4, 'Thích cách phim khai thác nỗi cô đơn của Peter sau biến cố cũ, không bị biến thành phim hài nhảm mà có chiều sâu rõ rệt.', TRUE, 0.84, NOW() - INTERVAL '57 hours'),
    (34, 2, 25, 4, 'Haven''t seen a Marvel Movie in a long time, haven''t really wanted to either. Last one I saw was Spider-Man... which I think is the case with a lot of people.', TRUE, 0.84, NOW() - INTERVAL '62 hours'),
    (35, 2, 4, 3, 'Nửa sau hành động rất đã nhưng phản diện chính có động cơ hơi đơn giản, giá mà được khai thác thêm 10 phút nữa sẽ trọn vẹn hơn.', TRUE, 0.65, NOW() - INTERVAL '67 hours'),
    (36, 2, 5, 5, 'Bộ giáp mới của Spider-Man lên màn ảnh rộng nhìn quá ngầu! Nhạc nền phối lại theme kinh điển nghe phát là phấn khích ngay.', TRUE, 0.91, NOW() - INTERVAL '72 hours'),
    (37, 2, 6, 4, 'Well made and all around fun and entertaining entry in the Spider-Man franchise features fine performances all around and nice twist (thankfully I avoided spoilers). It''s not amongst the best in the comic book genre or anything (though still ranks in my top 15 in that category), but I had a good time. Tom Holland is still perfect in the role and I liked his scenes with Zendaya. 4.25/5', TRUE, 0.84, NOW() - INTERVAL '77 hours'),
    (38, 2, 7, 4, 'Zendaya dù ít đất diễn hơn phần trước nhưng mỗi lần xuất hiện đều chạm đúng cảm xúc. Rất hóng phần tiếp theo của bộ ba mới.', TRUE, 0.83, NOW() - INTERVAL '82 hours'),
    (39, 2, 8, 5, 'Đi coi suất 19h30 kín rạp luôn mà không khí cực kỳ đã. Quét mã QR vào cổng nhanh gọn, ghế ngồi thoải mái.', TRUE, 0.89, NOW() - INTERVAL '87 hours'),
    (40, 2, 9, 4, 'SPOILERS AHEAD: I loved the movie, I’m not going to lie. It feels different, daring, and genuinely confident in its own identity. Jon Watts should be taking notes. That said, I do feel that Hulk/Banner deserved a much larger role. The character had the potential to contribute a great deal to the story, but they never fully took advantage of him.', TRUE, 0.84, NOW() - INTERVAL '92 hours'),
    (41, 2, 10, 4, 'Even with its minor flaws, Spider-Man: Brand New Day is the best Tom Holland Spider-Man film to date and easily the most exciting the MCU has been in years. Spectacular performances, sensational action choreography, an amazingly mesmerizing story, and some of the most astonishing web-slinging sequences of any Spider-Man film to date help solidify Brand New Day as one of the best Spider-Man films ever.', TRUE, 0.84, NOW() - INTERVAL '97 hours'),
    (42, 2, 11, 4, '"Peter Parker" (Tom Holland) is pining. After having to sacrifice everyone''s memory of him to save the world in the last film, he now has to swing from building to building in his red and blue kevlar stopping crimes whilst the biggest of all - his loss of "MJ" (Zendaya) remains unsolvable.', TRUE, 0.84, NOW() - INTERVAL '102 hours'),
    (43, 2, 12, 3, 'Not an absolute disaster, but 6.5/10 at best. It falls well short of the previous trilogy, and it baffles me how it’s breaking records and pulling top reviews. It felt like a tired, bloated movie riding purely on hype and pent-up demand for a Tom Holland outing. My biggest issue was the core supporting cast. The emotional weight of No Way Home relied on Peter''s sacrifice so they could live safe lives.', TRUE, 0.73, NOW() - INTERVAL '107 hours'),
    (44, 3, 19, 5, 'Trải nghiệm IMAX Laser đỉnh cao thực sự! Phần âm thanh của Hans Zimmer rung chuyển cả phòng chiếu, hình ảnh đại cảnh sa mạc Arrakis quá hoành tráng. Xứng đáng là siêu phẩm sci-fi thế kỷ.', TRUE, 0.97, NOW() - INTERVAL '9 hours'),
    (45, 3, 20, 5, 'Diễn xuất của Timothée Chalamet và Zendaya quá đỉnh, chemistry bùng nổ. Nhịp phim dồn dập hơn hẳn phần 1, trường đoạn cưỡi sâu cát mãn nhãn 10/10!', TRUE, 0.94, NOW() - INTERVAL '14 hours'),
    (46, 3, 21, 5, 'FULL SPOILER-FREE REVIEW @ "Dune: Part Two surpasses even the highest expectations, establishing itself as an unquestionable technical masterpiece of blockbuster filmmaking.', TRUE, 0.94, NOW() - INTERVAL '19 hours'),
    (47, 3, 22, 5, 'Phim quá hay, xem 167 phút mà cảm giác trôi qua như chớp mắt. Cảnh đấu trường đen trắng của hành tinh Giedi Prime thực sự là đỉnh cao nghệ thuật quay phim.', TRUE, 0.92, NOW() - INTERVAL '24 hours'),
    (48, 3, 23, 4, 'Hình ảnh và âm thanh không có điểm gì để chê. Trừ nhẹ 1 sao vì một vài chi tiết chính trị ở cuối phim diễn ra hơi nhanh nếu chưa đọc tiểu thuyết.', TRUE, 0.82, NOW() - INTERVAL '29 hours'),
    (49, 3, 24, 4, 'As anticipated, a thrilling watch! I enjoyed <em>''Dune''</em>, though remember thinking it was obviously a complete set-up to a sequel and that this would only improve upon its predecessor - and that''s very much the case. <em>''Dune: Part Two''</em> is excellent!', TRUE, 0.84, NOW() - INTERVAL '34 hours'),
    (50, 3, 25, 5, 'Xem lại ngoài rạp để chuẩn bị đón Phần Ba mà vẫn sởn gai ốc ở phân cảnh Paul phát biểu trước tộc Fremen. Tuyệt tác điện ảnh hiện đại!', TRUE, 0.95, NOW() - INTERVAL '39 hours'),
    (51, 3, 4, 4, 'Austin Butler và Javier Bardem tạo dấu ấn quá mạnh, nhân vật Stilgar vừa nghiêm trang vừa duyên dáng khiến rạp cười ồ lên mấy lần.', TRUE, 0.85, NOW() - INTERVAL '44 hours'),
    (52, 3, 5, 4, 'This is certainly a great looking film to see on a big screen with some really effective, almost industrially sounding, audio - but what happened to the story? It''s wafer thin and really stretched out for 2¾ hours. We pick up with "Paul" (Timothée Chalamet) and his mother (Rebecca Ferguson) trying to convince the "Fremen" that they are worth the hassle.', TRUE, 0.84, NOW() - INTERVAL '49 hours'),
    (53, 3, 6, 5, 'Màu sắc sa mạc vàng rực tương phản với bầu trời đêm cực kỳ sắc nét trên màn chiếu Cinem. Âm bass lúc sâu cát xuất hiện rung cả ghế ngồi!', TRUE, 0.91, NOW() - INTERVAL '54 hours'),
    (54, 3, 7, 4, 'Denis Villeneuve kiểm soát quy mô sử thi quá tài tình, vừa mãn nhãn vừa giữ được bi kịch nội tâm của nhân vật Paul Atreides.', TRUE, 0.83, NOW() - INTERVAL '59 hours'),
    (55, 3, 8, 4, 'Great but a little long. Sexier than LotR and no hair. Yell acting. Jabba bathes in black goo and kills women horribly. Walken is hilarious. Zendaya still an addict. Bridges is a bit self-serious. Amazing visuals. Really enjoyed...was glad and a bit bored by the end. Shorter Dunes please.', TRUE, 0.84, NOW() - INTERVAL '64 hours'),
    (56, 3, 9, 5, 'Càng xem kỹ càng thấy nhiều chi tiết ẩn dụ đắt giá về quyền lực và đức tin. Quá xứng đáng ra rạp xem lại trước khi Phần Ba công chiếu.', TRUE, 0.90, NOW() - INTERVAL '69 hours'),
    (57, 3, 10, 4, 'Nhạc nền và thiết kế phục trang xứng đáng điểm tuyệt đối. Ai chưa xem phần 1 nên đọc tóm tắt sơ qua trước khi ra rạp cho dễ theo dõi.', TRUE, 0.79, NOW() - INTERVAL '74 hours'),
    (58, 3, 11, 4, 'Saw it on the bigger screen, which was worth it. The worms were quite large. The movie has a great way of passing across the grand scale of the world in a way that michael bay can never understand how to do with his robots movies. It did stretch on quite a bit, looking back not even sure where all the three hours went. Its just all shaping up for the big battle with a bit of political intrigue here and there.', TRUE, 0.84, NOW() - INTERVAL '79 hours'),
    (59, 3, 12, 5, 'Đỉnh cao của thể loại khoa học viễn tưởng! Bắp phô mai tại quầy Cinem giòn thơm, trải nghiệm xem IMAX quá trọn vẹn.', TRUE, 0.93, NOW() - INTERVAL '84 hours'),
    (60, 3, 13, 4, 'I had to watch Dune part 1 because if I didn''t, I would not have known what to expect in Dune part 2. The movie was incredible. To see it on the big screen really makes a difference. You need to see every angle possible. I understand why it needed to be that way. I loved the movie. I would watch Dune 1 and 2 over again. I didn''t like the scene where Feyd-Rautha died.', TRUE, 0.84, NOW() - INTERVAL '89 hours'),
    (61, 3, 14, 4, 'Not bad Overall, a nice movie. But it was not something extraordinary. The acting and direction were pretty average. There were a lot of editing mistakes. In some scenes, you feel like it was rushed. Some scenes feel like they are missing context. Some scenes are unnecessarily slow-paced. There were a lot of stupid and logical fallacies. First, they show how dangerous those ''worms'' are and run for life.', TRUE, 0.84, NOW() - INTERVAL '94 hours'),
    (62, 3, 15, 4, 'I remember the first film, no not the first in this contemporary series but the first attempt to bring the books, to cinema. In terms of contextual cohesiveness and pacing I feel it did a better job, than its latter day counterpart. I believe with this effort they are going for sweeping epic but somehow it comes across as inexplicably pedestrian.', TRUE, 0.84, NOW() - INTERVAL '99 hours'),
    (63, 3, 16, 4, 'First of all, it just got dark when paul called out chani''s rival princess :)) Funny though! The blue thing that they called they called WATER OF LIFE is just so mysterious,,it literally controls them i suppose! I literally enjoyed that part when chani slapped paul after being consious :))) also paul is a whole bloodline bearer ig while the harkonnens are just gay :.> Also the war parts were amazing.', TRUE, 0.84, NOW() - INTERVAL '104 hours'),
    (64, 4, 24, 5, 'Quá đỉnh cho fan Đấu Trường Sinh Tử! Joseph Zada vào vai Haymitch thời trẻ xuất sắc ngoài mong đợi, vừa lém lỉnh vừa bi tráng. Huyết trường lần thứ 50 tàn khốc và kịch tính hơn hẳn các phần trước.', TRUE, 0.94, NOW() - INTERVAL '3 hours'),
    (65, 4, 25, 5, 'Bối cảnh Capitol hoa lệ đối lập với sự khốc liệt trong đấu trường được Francis Lawrence dàn dựng quá đã mắt. Ralph Fiennes và Jesse Plemons diễn xuất áp đảo từng khung hình.', TRUE, 0.91, NOW() - INTERVAL '8 hours'),
    (66, 4, 4, 4, 'THE HUNGER GAMES: SUNRISE ON THE REAPING is my second favorite film in the franchise. Joseph Zada is extremely compelling in his first big lead, and the story finally turns Haymitch from a familiar archetype into a complex, tragic, oddly inspiring character. Mckenna Grace, Glenn Close, Jesse Plemons, and Kieran Culkin lead a great ensemble around him.', TRUE, 0.84, NOW() - INTERVAL '13 hours'),
    (67, 4, 5, 4, 'Dù đã biết trước kết cục của Haymitch nhưng cách phim kể câu chuyện và xây dựng tình đồng đội vẫn khiến mình hồi hộp đến phút cuối, rưng rưng ở đoạn kết.', TRUE, 0.85, NOW() - INTERVAL '18 hours'),
    (68, 4, 6, 5, 'Âm nhạc, góc quay và màu phim đậm chất điện ảnh. 159 phút nhưng không có cảnh thừa nào, xem trên màn hình lớn cực kỳ cuốn hút.', TRUE, 0.89, NOW() - INTERVAL '23 hours'),
    (69, 4, 7, 3, 'You know that old saying about no good deed going unpunished, well rarely can that be more applicable than to poor old "Haymitch" (Joseph Zada) whose intervention at the selection for the 50th Hunger games sees him on that train en route to the Capitol arena and, we assume, certain death!', TRUE, 0.73, NOW() - INTERVAL '28 hours'),
    (70, 4, 8, 4, 'Một tiền truyện chất lượng, giải đáp rất nhiều chi tiết đắt giá về quá khứ của Quận 12. Trừ nhẹ chút vì vài nhân vật phụ rời cuộc chơi hơi nhanh.', TRUE, 0.79, NOW() - INTERVAL '33 hours'),
    (71, 4, 9, 5, 'Đấu trường Huyết trường Tứ phân đẹp rực rỡ nhưng ẩn chứa cạm bẫy chết người ở mọi góc khuất — tương phản thị giác quá xuất sắc!', TRUE, 0.92, NOW() - INTERVAL '38 hours'),
    (72, 4, 10, 4, 'Film Review Haiku Ending known, still held / Good casting, all round / A better one, if honest filmreviewhaiku', TRUE, 0.84, NOW() - INTERVAL '43 hours'),
    (73, 4, 11, 4, 'Mckenna Grace và Glenn Close đóng vai phụ cực ấn tượng, nâng tầm chất kịch tính cho toàn bộ nửa đầu ở Capitol.', TRUE, 0.84, NOW() - INTERVAL '48 hours'),
    (74, 4, 12, 5, 'Sau khi đọc tiểu thuyết mình rất kỳ vọng và bản điện ảnh thực sự không làm thất vọng. Cái kết nối thẳng sang câu chuyện của Katniss sau này quá tinh tế.', TRUE, 0.90, NOW() - INTERVAL '53 hours'),
    (75, 4, 13, 5, 'Francis Lawrence brings back the dread and spectacle of the Capitol with sharper political stakes than ever. Joseph Zada carries the entire film with a raw, unforgettable performance as young Haymitch.', TRUE, 0.92, NOW() - INTERVAL '58 hours'),
    (76, 4, 14, 4, 'Âm thanh tiếng đại bác báo hiệu trong đấu trường nghe vang dội rất ám ảnh. Rất đáng xem đối với cả khán giả mới lẫn fan lâu năm.', TRUE, 0.81, NOW() - INTERVAL '63 hours'),
    (77, 4, 15, 3, 'Phần chuẩn bị trước khi vào đấu trường hơi dài khoảng 45 phút đầu, nhưng khi tiếng cồng vang lên thì kịch tính không rời mắt được.', TRUE, 0.66, NOW() - INTERVAL '68 hours'),
    (78, 4, 16, 4, 'Knowing how Haymitch ends up in the original trilogy makes every quiet triumph in Sunrise on the Reaping hit twice as hard. Great score, tense arena sequences, and stellar supporting turns.', TRUE, 0.84, NOW() - INTERVAL '73 hours'),
    (79, 4, 17, 5, 'Một trong những phần hay nhất của cả thương hiệu The Hunger Games. Đặt ghế đôi Sweetbox xem cùng bạn gái cực kỳ ưng ý.', TRUE, 0.88, NOW() - INTERVAL '78 hours'),
    (80, 4, 18, 4, 'A surprisingly moving prequel that deepens the lore of District 12 without feeling like empty fan service. The Quarter Quell arena looks stunning in IMAX.', TRUE, 0.80, NOW() - INTERVAL '83 hours'),
    (81, 5, 7, 5, 'Một làn gió mới táo bạo cho vũ trụ DC! Phim đậm chất kinh dị biến đổi cơ thể (body horror) pha lẫn bi kịch tâm lý Hollywood, xem mà rợn hết cả gai ốc.', TRUE, 0.93, NOW() - INTERVAL '5 hours'),
    (82, 5, 8, 5, 'Tom Rhys Harries diễn quá nhập tâm, từ sự tuyệt vọng của một diễn viên bị hủy hoại dung mạo đến cơn cuồng nộ hóa quái vật. Hóa trang thực tế đẹp đến ám ảnh.', TRUE, 0.90, NOW() - INTERVAL '10 hours'),
    (83, 5, 9, 4, 'I originally thought this was a straight horror film, so I was surprised to find out it was more of a drama, but I LOVED the visual effects!', TRUE, 0.84, NOW() - INTERVAL '15 hours'),
    (84, 5, 10, 4, 'Không cần biết quá nhiều về Batman vẫn hiểu trọn vẹn câu chuyện độc lập này. Âm thanh kinh dị làm rất tốt, giật mình mấy pha trong phòng chiếu tối.', TRUE, 0.84, NOW() - INTERVAL '20 hours'),
    (85, 5, 11, 4, 'Bầu không khí u ám đặc trưng của Gotham được tái hiện cực chất, Naomi Ackie diễn rất tự nhiên. Khuyến nghị ai yếu tim cân nhắc vì có vài cảnh hơi rùng rợn.', TRUE, 0.80, NOW() - INTERVAL '25 hours'),
    (86, 5, 12, 4, 'CLAYFACE is a grotesque, committed body horror villain origin story that’s refreshingly standalone. Tom Rhys Harries gives a pretty great lead performance, subtle for most of it and menacing when it counts. Naomi Ackie is good alongside him. The practical effects and prosthetics are remarkable, the disco set piece is a blast, and the airplane bathroom scene had me looking away.', TRUE, 0.84, NOW() - INTERVAL '30 hours'),
    (87, 5, 13, 3, 'Ý tưởng và hiệu ứng biến hình ấn tượng 9/10, nhưng kịch bản đoạn cuối chuyển biến tâm lý nhân vật hơi gấp một chút.', TRUE, 0.64, NOW() - INTERVAL '35 hours'),
    (88, 5, 14, 5, 'Đạo diễn James Watkins xử lý yếu tố kinh dị rất chắc tay, kết hợp chất bi kịch của nhân vật phản diện khiến người xem vừa sợ vừa thương.', TRUE, 0.91, NOW() - INTERVAL '40 hours'),
    (89, 5, 15, 5, 'The Dark Knight has many tragic villains, and Clayface is one I can''t help but feel bad for. This movie is horrifying, heartbreaking and completely original. Tom Rhys-Harries brings the character to life with a tragic and memorable performance. The body horror effects were grotesque and made my skin crawl. This movie has opened the door for a new era of DC films and I''m excited if a few of them end up being horror.', TRUE, 0.94, NOW() - INTERVAL '45 hours'),
    (90, 5, 16, 4, 'Hiệu ứng hóa trang thủ công kết hợp CGI cực kỳ chân thực, xem màn hình lớn thấy rõ từng chi tiết rùng mình.', TRUE, 0.85, NOW() - INTERVAL '50 hours'),
    (91, 5, 17, 4, 'Nhịp phim 109 phút vừa vặn, không bị lê thê. Âm thanh phòng chiếu 3D làm tăng độ căng thẳng lên gấp đôi.', TRUE, 0.81, NOW() - INTERVAL '55 hours'),
    (92, 5, 18, 2, 'Man, this had so much potential. This just flat out wasn’t good. It was entertaining because it’s an IP we haven’t seen before but the writing was bad, the acting wasn’t great, there was zero chemistry between the two love interests. The quick change from character to character was an interesting choice when it seemed the logic of the movie said something else. This just needed more time to bake.', TRUE, 0.63, NOW() - INTERVAL '60 hours'),
    (93, 5, 19, 5, 'Bất ngờ lớn nhất của dòng phim chuyển thể truyện tranh năm nay! Đậm chất điện ảnh và dám đi theo hướng T18 thực thụ.', TRUE, 0.89, NOW() - INTERVAL '65 hours'),
    (94, 5, 20, 3, 'Phim nặng tâm lý hơn là đánh đấm siêu anh hùng, ai thích phong cách phim kinh dị tâm lý u tối sẽ cực kỳ khoái.', TRUE, 0.62, NOW() - INTERVAL '70 hours'),
    (95, 5, 21, 4, 'James Watkins’ Clayface Is A Gruesome, Atmospheric Body-Horror Thriller That Reimagines One Of Batman’s Most Tragic Villains As A Hollywood Actor Whose Desperate Pursuit Of Beauty And Fame Leads To A Horrifying Transformation.', TRUE, 0.84, NOW() - INTERVAL '75 hours'),
    (96, 5, 22, 4, 'Tom Rhys Harries has come a long way since his "Secret Life of Flowers" (2017) only this film is something altogether uglier than that! He''s Hollywood heart-throb "Hagan" who discovers that there are consequences to not keeping it in his pants after he encounters "Mia" (Joana Ribiero) on a dancefloor.', TRUE, 0.84, NOW() - INTERVAL '80 hours'),
    (97, 5, 23, 4, 'This is a good movie. I enjoyed Tom Rhys Harries'' performance. There were moments towards the end that left me completely stunned. The director did a great job. With a blend of raw intensity and emotion, this film is excellent. The physical transformation, in particular, really brought the movie to life.', TRUE, 0.84, NOW() - INTERVAL '85 hours'),
    (98, 5, 24, 4, 'The body horror in Clayface is otherworldly. You see Matt''s face slipping off its bones, his skin bubbling and distorting constantly, his eyelids melting together, and his hand swelling to a larger size because of his rage. Clayface is essentially murderous Silly Putty, and that''s what makes him so versatile and, frankly, awesome.', TRUE, 0.84, NOW() - INTERVAL '90 hours'),
    (99, 6, 12, 5, 'Kiệt tác hoạt hình stop-motion mới của nhà Laika! Từng sợi len, tán rừng rêu phong đến chuyển động của đàn quạ đều tinh xảo đến mức khó tin là làm thủ công.', TRUE, 0.96, NOW() - INTERVAL '7 hours'),
    (100, 6, 13, 5, 'Cả nhà mình đi xem ai cũng trầm trồ từ đầu đến cuối. Thế giới khu rừng Wildwood vừa huyền bí vừa ấm áp tình chị em, màu phim đẹp như tranh vẽ.', TRUE, 0.93, NOW() - INTERVAL '12 hours'),
    (101, 6, 14, 5, 'WILDWOOD is a true masterpiece, and I don''t use that word lightly. Travis Knight and everyone at Laika spent years building, by hand, the most impressive stop-motion movie I''ve ever seen, one that deserves the "generational classic" stamp.', TRUE, 0.94, NOW() - INTERVAL '17 hours'),
    (102, 6, 15, 5, 'Đạo diễn Travis Knight tiếp tục giữ vững phong độ đỉnh cao sau Kubo. Nhạc phim du dương, hình ảnh sắc nét cực kỳ hợp xem cuối tuần cùng gia đình.', TRUE, 0.91, NOW() - INTERVAL '22 hours'),
    (103, 6, 16, 4, 'Đồ họa stop-motion xứng đáng tranh giải Oscar! Phần cốt truyện đoạn giữa hơi có chút phức tạp với trẻ nhỏ nhưng tổng thể vẫn rất lôi cuốn và giàu cảm xúc.', TRUE, 0.84, NOW() - INTERVAL '27 hours'),
    (104, 6, 17, 2, 'Technically its a marvel, but storywise it really falls flat. The stop-motion animation is so well done and fluid it looks like it could be computer generated. It must have taken an absolutely mammoth effort to create the film. The film has a painterly palette which looks gorgeous. Which is all the more shame as the characters and story let it down. The characters are less than one dimensional.', TRUE, 0.63, NOW() - INTERVAL '32 hours'),
    (105, 6, 18, 4, 'Rất thích cách phim xây dựng các nhân vật động vật cá tính và phản diện cực ngầu. Rạp Cinem chiếu màu sắc tươi và âm thanh trong trẻo.', TRUE, 0.82, NOW() - INTERVAL '37 hours'),
    (106, 6, 19, 5, 'Ánh nắng xuyên qua tán rừng thông trong phim đẹp mê hồn, từng chi tiết mô hình nhỏ xíu đều có hồn và cảm xúc.', TRUE, 0.94, NOW() - INTERVAL '42 hours'),
    (107, 6, 20, 4, 'A Defiant Handcrafted Miracle in an Age of Plastic Cinema There is a moment early in Wildwood when the Pacific Northwest sun filters through a canopy of moss draped Douglas firs, catching the frayed thread of Prue McKeel’s knit sweater and the subtle, microscopic wobble of miniature resin leaves. You can practically smell the rain-soaked soil.', TRUE, 0.84, NOW() - INTERVAL '47 hours'),
    (108, 6, 21, 4, 'Lồng tiếng của Carey Mulligan và Mahershala Ali cực kỳ truyền cảm. Phim có chút sắc thái cổ tích u tối rất riêng của hãng Laika.', TRUE, 0.86, NOW() - INTERVAL '52 hours'),
    (109, 6, 22, 5, 'Mình là người lớn đi xem một mình mà vẫn mê tít từ đầu tới cuối! Rất xứng đáng thưởng thức trên màn ảnh rộng để thấy hết độ kỳ công.', TRUE, 0.92, NOW() - INTERVAL '57 hours'),
    (110, 6, 23, 4, 'Despite being warned to keep her baby brother indoors, "Prue" takes him out on a trip around town and he gets pinched by a menacing murder of crows and taken deep into the impenetrable forest. She''s determined to get him back and so sets off into the dark and forbidding woods where she quickly encounters the coyotes - the guards of the "Dowager Governess".', TRUE, 0.84, NOW() - INTERVAL '62 hours'),
    (111, 6, 24, 4, 'Nhịp phim phiêu lưu hấp dẫn, có nhiều đoạn hài hước duyên dáng giữa Prue và Curtis. Cuối phim xúc động nhẹ.', TRUE, 0.80, NOW() - INTERVAL '67 hours'),
    (112, 6, 25, 5, 'Đưa hai bé đi xem sáng Chủ Nhật, bé nào cũng thích mê mấy nhân vật cú và cáo trong khu rừng cấm.', TRUE, 0.90, NOW() - INTERVAL '72 hours'),
    (113, 6, 4, 4, 'While I have enjoyed Laika''s works in the past (I still have yet to watch Kubo and the Two Strings), I have considered them my least favorite animation studio-or at least, one of them. And that is not the fault of the studio itself. Sometimes the animation style just doesn''t make any sense for the movie. For example, The Boxtrolls has some genuinely clever stop motion animation, but I always felt like Mr.', TRUE, 0.84, NOW() - INTERVAL '77 hours'),
    (114, 6, 5, 4, 'Laika has been crushing it for years and I don''t know if there''s been a more beautiful looking stop motion film than this one. A certainly worthy follow-up to Kubo and the Two Strings Travis Knight delivers another well told coming-of-age story about grief. I mostly know this story because it was written by Decemberist''s lead singer Colin Meloy, and I was surprised that they weren''t the music for the soundtrack.', TRUE, 0.84, NOW() - INTERVAL '82 hours'),
    (115, 7, 17, 5, 'Cuối cùng cũng có một bản phim Resident Evil nắm trọn cái hồn kinh dị sinh tồn của game gốc! Zach Cregger xây dựng bầu không khí rợn người trong đêm ở Raccoon City quá xuất sắc.', TRUE, 0.93, NOW() - INTERVAL '9 hours'),
    (116, 7, 18, 5, 'Không cần nhồi nhét quá nhiều nhân vật cũ mà kể câu chuyện mới cực kỳ cuốn hút qua góc nhìn người giao hàng y tế. Nhiều cảnh jumpscare làm cả rạp hét ầm lên!', TRUE, 0.90, NOW() - INTERVAL '14 hours'),
    (117, 7, 19, 4, 'This film is good, i really like the cast and the trame. This film have some problem in the second part of the film. The finale scene is bad. I can accepted that if you tell me there is going to be another movie. But this film is still good.', TRUE, 0.84, NOW() - INTERVAL '19 hours'),
    (118, 7, 20, 4, 'Âm thanh trong rạp nghe từng tiếng bước chân và tiếng gầm trong bóng tối siêu rùng rợn. Austin Abrams diễn xuất rất tự nhiên, dễ đồng cảm.', TRUE, 0.85, NOW() - INTERVAL '24 hours'),
    (119, 7, 21, 4, 'Thời lượng 94 phút gọn gàng, vào thẳng tâm bão không dài dòng lê thê. Rất hợp cho hội bạn mê phim zombie và kinh dị sinh tồn.', TRUE, 0.82, NOW() - INTERVAL '29 hours'),
    (120, 7, 22, 4, 'RE? NO, a generic comedy horror. It''s really hard to accept that ''comedy horror'' genre is a thing, like this one. A Uber courier (with no car) sets out to make a delivery-sparking uproarious laughter in what looks like a festival of stupidity-and ends up dead. RE (game saga) centers on an imminent pathological outbreak that triggers a massive socio-economic transformation of society.', TRUE, 0.84, NOW() - INTERVAL '34 hours'),
    (121, 7, 23, 3, 'Nửa đầu không khí căng thẳng 10/10, nửa sau chuyển sang hành động hơi nhanh và pha chút hài đen khá lạ so với kỳ vọng ban đầu.', TRUE, 0.65, NOW() - INTERVAL '39 hours'),
    (122, 7, 24, 5, 'Ánh sáng đèn pin loang lổ trong hành lang bệnh viện nhìn y hệt cảm giác cầm tay cầm chơi Resident Evil hồi xưa. Quá đã!', TRUE, 0.91, NOW() - INTERVAL '44 hours'),
    (123, 7, 25, 4, 'The best kind of survival horror knows that darkness is not merely a lack of light—it is a promise that something is waiting just beyond it. That instinct serves Resident Evil remarkably well, delivering a film that finally understands the eerie isolation and creeping dread that made the games so enduring. The atmosphere is easily one of the movie''s greatest strengths.', TRUE, 0.84, NOW() - INTERVAL '49 hours'),
    (124, 7, 4, 4, 'Zach Cregger tiếp tục chứng minh độ quái trong cách tạo căng thẳng sau Barbarian. Nhiều pha bẻ lái bất ngờ không đoán trước được.', TRUE, 0.84, NOW() - INTERVAL '54 hours'),
    (125, 7, 5, 4, 'Tạo hình sinh vật đột biến ghê rợn và rất thực tế, không bị giả trân. Âm thanh vòm của rạp Cinem gánh phần hù dọa cực tốt.', TRUE, 0.80, NOW() - INTERVAL '59 hours'),
    (126, 7, 6, 4, 'Courier "Bryan" (Austin Abrams) is charged with delivering a vital organ through snowy conditions to a distant city hospital whilst arguing with his girlfriend on the phone about what to do about her recently discovered pregnancy.', TRUE, 0.84, NOW() - INTERVAL '64 hours'),
    (127, 7, 7, 5, 'Đi xem suất tối cùng nhóm 4 đứa, có đứa giật mình làm rơi cả bắp rang haha. Phim giải trí kinh dị cực kỳ cuốn.', TRUE, 0.88, NOW() - INTERVAL '69 hours'),
    (128, 7, 8, 3, 'Đoạn kết mở hơi cụt một chút để dọn đường cho phần sau, nhưng tổng thể 90 phút trải nghiệm sinh tồn vẫn rất đáng tiền.', TRUE, 0.68, NOW() - INTERVAL '74 hours'),
    (129, 7, 9, 4, 'As a adaptation of the Resident Evil franchise, this is really, really good. It beats the last movie, Welcome to Raccoon City, and is far more in line with the feeling of playing a Resident Evil game. The main protagonist isn''t a skilled operative or military, he''s just a guy who happens to get tangled up in extraordinarily gory and scary circumstances. He therefore acts accordingly.', TRUE, 0.84, NOW() - INTERVAL '79 hours'),
    (130, 7, 10, 4, 'I went into RESIDENT EVIL having never played or watched a single entry in this franchise, and I still had a blast. Zach Cregger turns a video game he clearly loves into a horror-comedy that''s relentlessly gory, genuinely funny, and stuffed with jump scares that actually worked on me.', TRUE, 0.84, NOW() - INTERVAL '84 hours'),
    (131, 7, 11, 4, 'The 8th live action film of the Resident Evil series serves as a reboot by director Zach Cregger, the man behind the film, Weapons. This film plots a medical courier who must fight through an outbreak of infected monsters in a fictional town of Raccoon City. Ultimately, at the end of the movie, he becomes fully infected &amp; killed the last scientist, causing the cure to fall from the rooftop.', TRUE, 0.84, NOW() - INTERVAL '89 hours'),
    (132, 7, 12, 2, 'Resident Evil 2026 discards survival horror to deliver an relentless comedy special masquerading as an apocalyptic outbreak. Director Zach Cregger trades genuine dread for punchlines, turning bio-weapon chaos into an arena for cynical, rapid-fire banter.', TRUE, 0.63, NOW() - INTERVAL '94 hours'),
    (133, 8, 22, 5, 'Phim kinh dị tâm lý bất ngờ nhất năm! Kinh phí nhỏ nhưng cách đạo diễn Curry Barker tạo cảm giác rờn rợn, ám ảnh tâm trí hay hơn hẳn nhiều bom tấn kinh dị lớn.', TRUE, 0.92, NOW() - INTERVAL '3 hours'),
    (134, 8, 23, 5, 'Ý tưởng về chiếc Liễu Ước Nguyện vừa tò mò vừa đáng sợ. Phim không lạm dụng hù dọa rẻ tiền mà đánh thẳng vào nỗi sợ bị theo dõi và cái giá của sự ích kỷ.', TRUE, 0.89, NOW() - INTERVAL '8 hours'),
    (135, 8, 24, 3, 'Curry Barker has crafted something mostly special for an almost non-existent budget. The story is compelling, the acting is solid, and Obsession feels like a breath of fresh air in comparison to similar horror films. However, it’s disappointing that one shrill character trait nearly ruins the entire film.', TRUE, 0.73, NOW() - INTERVAL '13 hours'),
    (136, 8, 25, 4, 'Diễn xuất của Michael Johnston và Inde Navarrette rất tròn vai, càng về cuối sự rùng rợn càng leo thang khiến mình ngồi dính vào ghế.', TRUE, 0.85, NOW() - INTERVAL '18 hours'),
    (137, 8, 4, 4, 'Bầu không khí ngột ngạt, quay phim khéo léo tận dụng khoảng tối cực kỳ hiệu quả. Đi xem buổi tối với người yêu là đúng bài!', TRUE, 0.80, NOW() - INTERVAL '23 hours'),
    (138, 8, 5, 4, '"Bear" (Michael Johnston) has a crush on his pal "Nikki" (Inde Navarrette) but it''s a love that dare not speak it''s name. He hasn''t the courage to even ask her out! When she decides that she has had enough of their two-horse town and wants to move away, he decides to buy her a gift and alights on a "make a wish" toy.', TRUE, 0.84, NOW() - INTERVAL '28 hours'),
    (139, 8, 6, 3, 'Kịch bản sáng tạo và nhiều cảnh lạnh sống lưng, nhưng có một nhân vật phụ tính cách hơi ồn ào làm giảm chút không khí căng thẳng.', TRUE, 0.66, NOW() - INTERVAL '33 hours'),
    (140, 8, 7, 5, 'Cảnh trong phòng ngủ nửa đêm thực sự làm mình lạnh gáy, về nhà vẫn còn nhớ! Lâu rồi mới coi một phim kinh dị gây ám ảnh dai dẳng như vậy.', TRUE, 0.91, NOW() - INTERVAL '38 hours'),
    (141, 8, 8, 4, '"Waking up in the middle of the night with the eerie sense that you’re being watched, only to look down and see your kid standing pitch-black next to your bed staring at you. That is the exact level of visceral dread this movie locks you into." Obsession is one of those rare, deeply unsettling horror films that doesn''t just want to jump-scare you—it actively wants to get under your skin and suffocate you.', TRUE, 0.84, NOW() - INTERVAL '43 hours'),
    (142, 8, 9, 4, 'Cách dựng âm thanh tĩnh lặng đột ngột rồi bùng nổ rất tinh tế. Không cần máu me quá đà mà vẫn khiến cả rạp im phăng phắc.', TRUE, 0.84, NOW() - INTERVAL '48 hours'),
    (143, 8, 10, 4, 'Đạo diễn trẻ nhưng tư duy góc máy và nhịp kể chuyện rất chắc tay. Rất đáng ủng hộ các tác phẩm kinh dị độc lập chất lượng như thế này.', TRUE, 0.82, NOW() - INTERVAL '53 hours'),
    (144, 8, 11, 4, 'Obsession is an supernatural phychological horror film directed by Curry Barker, a youtuber turned filmmaker and what a crazy film he had made on a budget 1 million dollars. The concept itself is so interesting but terrifying at the same time that will make you think that why and how would Curry had come with such an idea.', TRUE, 0.84, NOW() - INTERVAL '58 hours'),
    (145, 8, 12, 5, 'Plot twist 15 phút cuối quá thông minh và rùng rợn! Ra khỏi rạp hai đứa cứ bàn tán mãi về ý nghĩa của lời ước.', TRUE, 0.90, NOW() - INTERVAL '63 hours'),
    (146, 8, 13, 4, 'Thời lượng 109 phút vừa đủ để đẩy cảm xúc lên đỉnh điểm. Khuyên mọi người đừng xem spoiler trước khi đi nhé.', TRUE, 0.78, NOW() - INTERVAL '68 hours'),
    (147, 8, 14, 5, 'Curry Barker’s feature debut is a flawless, deeply unsettling masterpiece that takes the classic "be careful what you wish for" trope and turns it into a relentless nightmare. The film centers on a music store employee who uses a supernatural trinket to force his longtime crush to love him, unleashing a wave of horrifying, unhinged consequences.', TRUE, 0.94, NOW() - INTERVAL '73 hours'),
    (148, 8, 15, 4, 'Creepy and lovely. There''s a movie called Smile which shares some of its constituent elements to this movie in that the creepiness of it builds over time and then becomes unimaginably violent towards the end. This movie does that quite well and it is very effective at building its tension. So when the mind-numbing violence does happen, it Hogan impact and a significance.', TRUE, 0.84, NOW() - INTERVAL '78 hours'),
    (149, 8, 16, 3, 'A well-acted take on an age-old monkey paw trope. For a low-budget debut, Curry Baker has made quite a splash. However, any ''horror'' here was through cheap audio cues, and the narrative will require you to do advanced gymnastics with your willing suspension of disbelief. A poor narrative, with unimaginative cinematography and choppy audio, the stellar acting by the cast is the only thing keeping this movie alive.', TRUE, 0.73, NOW() - INTERVAL '83 hours'),
    (150, 8, 17, 4, 'A chilling reminder that the shortest route isn’t always the fastest; in Obsession, it becomes a deadly psychological trap where the journey ends and the traveler vanishes.🫠🤫', TRUE, 0.84, NOW() - INTERVAL '88 hours'),
    (151, 8, 18, 2, 'I know I''m supposed to say I love this movie and it''s the best thing I''ve seen this year (cause, for some reason, it seems to be the current movie fad among White audiences) but I''m gonna be real: Obsession is a mess of a rag doll strewn up with overused clichés and age-old literary and movie tropes.', TRUE, 0.63, NOW() - INTERVAL '93 hours'),
    (152, 9, 5, 5, 'Fan dòng game Street Fighter xem mà phấn khích tột độ! Tạo hình Ryu, Ken và Chun-Li cực chuẩn tinh thần thập niên 90, mấy đòn Hadouken lên màn ảnh rộng nhìn quá đã.', TRUE, 0.92, NOW() - INTERVAL '5 hours'),
    (153, 9, 6, 4, 'Andrew Koji và Noah Centineo đánh võ thật rất đẹp mắt, không bị cắt cảnh chóng mặt. Nhạc nền phối lại từ game gốc nghe phát là nổi da gà!', TRUE, 0.86, NOW() - INTERVAL '10 hours'),
    (154, 9, 7, 4, 'I didn''t regret watching it, a lot better than the older Street Fighter/Mortal Kombat movies. I liked the flow, the characters &amp; actors, the fighting moves, and the use of anime sequences (changing to/from anime helped as well to keep me interested).', TRUE, 0.84, NOW() - INTERVAL '15 hours'),
    (155, 9, 8, 4, 'Callina Liang vào vai Chun-Li cực kỳ nhanh nhẹn và thần thái. Phim biết mình là phim hành động võ thuật giải trí nên nhịp rất gọn và cuốn.', TRUE, 0.83, NOW() - INTERVAL '20 hours'),
    (156, 9, 9, 5, 'Các trận đối kháng trong giải Chiến Binh Thế Giới dàn dựng quá nhiệt, cả rạp ồ lên mỗi khi nhân vật tung chiêu đặc trưng!', TRUE, 0.89, NOW() - INTERVAL '25 hours'),
    (157, 9, 10, 4, 'As someone who grew up mastering combos and bonding over Street Fighter across console generations with my brother, this adaptation delivered everything we hoped for.', TRUE, 0.84, NOW() - INTERVAL '30 hours'),
    (158, 9, 11, 3, 'Kịch bản tuyến âm mưu phía sau hơi đơn giản và dễ đoán, nhưng bù lại phần hành động võ thuật và sự hoài niệm 1993 làm quá tốt.', TRUE, 0.67, NOW() - INTERVAL '35 hours'),
    (159, 9, 12, 4, 'David Dastmalchian đóng phản diện cực kỳ có duyên và quái dị. Xem cùng hội bạn mê game đối kháng là cười và hò reo suốt buổi.', TRUE, 0.84, NOW() - INTERVAL '40 hours'),
    (160, 9, 13, 3, 'STREET FIGHTER delivers exactly what it sells: dumb fun packed with references for fans of the game, made by people fully aware of how silly the whole thing is. The 2D animated sequences are the clear highlight, the fights are intense and energetic, and the neon-retro look and practical sets give it more personality than the recent Mortal Kombat films.', TRUE, 0.73, NOW() - INTERVAL '45 hours'),
    (161, 9, 14, 4, 'Bối cảnh năm 1993 phối màu neon bắt mắt, âm thanh từng cú đấm đá vang dội cực kỳ uy lực ở phòng chiếu Cinem.', TRUE, 0.81, NOW() - INTERVAL '50 hours'),
    (162, 9, 15, 5, 'Bản chuyển thể Street Fighter tử tế và giải trí nhất từ trước đến nay! Nhớ ở lại xem cảnh hé lộ nhân vật mới ở cuối nhé.', TRUE, 0.88, NOW() - INTERVAL '55 hours'),
    (163, 9, 16, 2, 'Street Fighter has its moments, but it never quite comes together. There’s some fun in seeing these characters brought to life, and the action provides occasional entertainment, but the story gives you little reason to care between fights. The cheesiness sometimes works in its favor; other times, it just makes everything feel awkward.', TRUE, 0.63, NOW() - INTERVAL '60 hours'),
    (164, 9, 17, 4, '120 phút hành động mãn nhãn, không dài dòng đạo lý. Combo bắp nước + phim này là đúng chuẩn giải trí cuối tuần.', TRUE, 0.79, NOW() - INTERVAL '65 hours'),
    (165, 9, 18, 3, '“Envy is the seed from which evil grows”. Hmmm - never some truer words, but that is about the only seed that will sprout from this. The menacing "Lord Bison" (David Dastmalchian) has been trying to obtain some super-human powers but thus far hasn''t quite managed, so decides he needs to lure back the legendary "Ryu" (Andrew Koji) from his reclusiveness. How to do that though?', TRUE, 0.73, NOW() - INTERVAL '70 hours'),
    (166, 9, 19, 3, 'Kitao Sakurai’s Street Fighter Is A Colorful, Over-The-Top Adaptation Of Capcom’s Legendary Fighting-Game Franchise That Embraces Arcade Nostalgia, Outrageous Characters, And Explosive Martial-Arts Action. Andrew Koji Brings Intensity To Ryu, Noah Centineo Adds Personality As Ken Masters, And Callina Liang Makes A Strong Impression As Chun-Li.', TRUE, 0.73, NOW() - INTERVAL '75 hours'),
    (167, 10, 10, 5, 'Màn lột xác ngoạn mục của Tom Cruise dưới bàn tay đạo diễn Alejandro G. Iñárritu! Không còn là điệp viên giải cứu thế giới quen thuộc mà là một vai diễn châm biếm điên rồ và đầy chiều sâu.', TRUE, 0.93, NOW() - INTERVAL '7 hours'),
    (168, 10, 11, 5, 'Góc máy one-shot đặc trưng của Iñárritu quay đẹp đến nghẹt thở, kết hợp hài đen (dark comedy) sắc sảo châm biếm giới tỷ phú quyền lực.', TRUE, 0.90, NOW() - INTERVAL '12 hours'),
    (169, 10, 12, 4, 'I got early access to this movie and this movie was absolute banger i don''t care what people say this is one of the best Tom cruise movies ever Absolute Cinema🙌🏻', TRUE, 0.84, NOW() - INTERVAL '17 hours'),
    (170, 10, 13, 4, 'Dàn diễn viên phụ như Riz Ahmed, John Goodman và Sandra Hüller ai cũng diễn chắc tay. Phim ồn ào, hỗn loạn một cách có chủ đích và rất đáng suy ngẫm.', TRUE, 0.84, NOW() - INTERVAL '22 hours'),
    (171, 10, 14, 4, 'Nhịp phim dồn dập như tàu lượn siêu tốc, Tom Cruise chứng minh khả năng diễn xuất cực đa dạng. Một tác phẩm khác biệt hẳn mặt bằng bom tấn thông thường.', TRUE, 0.80, NOW() - INTERVAL '27 hours'),
    (172, 10, 15, 3, 'Some movies seem destined for mixed reactions. That may be somewhat apparent before their release, but it invariably surfaces once in distribution. And it would seem to be very much the case with the latest and long-awaited release from writer-director Alejandro G. Iñárritu, a project that has been heavily promoted for some time.', TRUE, 0.73, NOW() - INTERVAL '32 hours'),
    (173, 10, 16, 3, 'Phong cách hài đen hơi kén người xem, đoạn giữa hơi dồn dập lời thoại nhưng cái kết để lại dư âm rất mạnh.', TRUE, 0.66, NOW() - INTERVAL '37 hours'),
    (174, 10, 17, 5, 'Cảnh quay ngoài Bắc Cực quá hoành tráng, âm thanh sắc nét từng tiếng băng vỡ. Iñárritu vẫn là bậc thầy về dàn dựng khung hình.', TRUE, 0.91, NOW() - INTERVAL '42 hours'),
    (175, 10, 18, 4, 'DIGGER hammers its numerous capitalistic themes with zero subtlety, and yes, it''s loud, repetitive, and not as funny as the comedy of catastrophic proportions it thinks it is. But I quite enjoyed riding this crazy rollercoaster of a movie.', TRUE, 0.84, NOW() - INTERVAL '47 hours'),
    (176, 10, 19, 4, 'Lời thoại châm biếm thâm thúy, nhiều đoạn vừa buồn cười vừa thấy rợn vì quá giống hiện thực. Sandra Hüller diễn vài cảnh mà sáng bừng màn ảnh.', TRUE, 0.83, NOW() - INTERVAL '52 hours'),
    (177, 10, 20, 4, 'Ai mong chờ phim hành động kiểu Mission Impossible sẽ hơi bất ngờ, nhưng nếu mở lòng đón nhận chất nghệ thuật châm biếm thì xem cực đã.', TRUE, 0.79, NOW() - INTERVAL '57 hours'),
    (178, 10, 21, 4, '"Digger" (Tom Cruise) is an oil gazzillionaire who cares little for safety or the environment as he determines to milk the planet of as many of it''s resources as he can before someone tells him to stop.', TRUE, 0.84, NOW() - INTERVAL '62 hours'),
    (179, 10, 22, 5, 'Ứng cử viên nặng ký mùa giải thưởng năm nay! Tom Cruise diễn xuất đỉnh cao nhất sự nghiệp trong 15 năm trở lại đây.', TRUE, 0.88, NOW() - INTERVAL '67 hours'),
    (180, 10, 23, 4, 'May Contain Spoilers: I think love Digger. It’s a beautiful, but bleak film. One which you only truly understand after letting it sit for a few days. As I have done. From the very beginning, Iñárritu does the unthinkable - daring you to dislike it. The sound design, cinematography, make-up - all stunning, but deeply uncomfortable.', TRUE, 0.84, NOW() - INTERVAL '72 hours'),
    (181, 10, 24, 5, 'One of the greatest films ive ever had the pleasure of watching.. The marketing for this movie was a little subpar, went in not knowing really what to expect but I had heard nothing but good things about it. I was definitely NOT disappointed.', TRUE, 0.94, NOW() - INTERVAL '77 hours'),
    (182, 10, 25, 3, 'A very interesting film and certainly not deserving of negativity critics have heaped on it. Tom Cruise is wonderful here and while the film may not be for everyone, its certainly worth a watch.', TRUE, 0.73, NOW() - INTERVAL '82 hours'),
    (183, 11, 15, 5, 'Đạo diễn Na Hong-jin (The Wailing) trở lại chưa bao giờ làm người xem thất vọng! Không khí làng chài biên giới u ám, bí ẩn và càng về sau càng bùng nổ quy mô ngoài sức tưởng tượng.', TRUE, 0.94, NOW() - INTERVAL '9 hours'),
    (184, 11, 16, 5, 'Hwang Jung-min và Jo In-sung diễn quá đỉnh, thêm sự góp mặt bất ngờ của Michael Fassbender và Alicia Vikander tạo nên cảm giác điện ảnh tầm cỡ quốc tế.', TRUE, 0.91, NOW() - INTERVAL '14 hours'),
    (185, 11, 17, 2, 'An old saying maintains “Never put the cart before the horse,” an observation whose implications should be obvious. That applies in filmmaking, too: When a standalone production is thought to be the inspiration for a new franchise, the creators need to be careful not to get ahead of themselves.', TRUE, 0.63, NOW() - INTERVAL '19 hours'),
    (186, 11, 18, 4, 'Cách phim dẫn dắt từ tin đồn có hổ trong làng sang thảm họa khoa học viễn tưởng cực kỳ mượt mà, kỹ xảo và âm thanh bùng nổ đã mắt.', TRUE, 0.85, NOW() - INTERVAL '24 hours'),
    (187, 11, 19, 4, 'Mạch phim căng thẳng dần đều, diễn biến tâm lý đám đông rất chân thực kiểu điện ảnh Hàn Quốc. Phim dài 157 phút nhưng cuốn từng phân cảnh.', TRUE, 0.81, NOW() - INTERVAL '29 hours'),
    (188, 11, 20, 3, 'The discovery of a badly mauled cow is quite perplexing for the local police chief (Hwang Jung-min), especially when a few of his wise-cracking citizens suggest it might have been caused by a marauding tiger! It doesn''t take him long to realise that whatever it is, it''s a great deal bigger and more menacing than a cat as he returns to town and finds scenes of death and destruction with gunfire sounding regularly.', TRUE, 0.73, NOW() - INTERVAL '34 hours'),
    (189, 11, 21, 3, 'Phần hành động và hình ảnh ấn tượng, nhưng cái kết mở để ngỏ cho phần sau làm mình hơi hụt hẫng nhẹ lúc đèn rạp bật sáng.', TRUE, 0.64, NOW() - INTERVAL '39 hours'),
    (190, 11, 22, 5, 'Trường đoạn đấu súng trong sương mù ngoài bến cảng quay quá chân thực và căng thẳng, âm thanh loa rạp nghe rền vang cả ngực!', TRUE, 0.90, NOW() - INTERVAL '44 hours'),
    (191, 11, 23, 4, 'Hope is one of the most well-rounded action thrillers of the year. The clunky ending does drop its otherwise action-packed masterpiece status down slightly, but Hope effortlessly blends so many genres with stellar performances, impressive gore, and intensely riveting action sequences.', TRUE, 0.84, NOW() - INTERVAL '49 hours'),
    (192, 11, 24, 4, 'Jung Ho-yeon đóng vai nữ cảnh sát cực ngầu và có chiều sâu. Phim pha trộn tài tình giữa giật gân, hành động và viễn tưởng.', TRUE, 0.84, NOW() - INTERVAL '54 hours'),
    (193, 11, 25, 4, 'Bối cảnh ngôi làng vùng biên giới hoang sơ quay cực đẹp, tạo cảm giác cô lập đúng chất điện ảnh Na Hong-jin.', TRUE, 0.79, NOW() - INTERVAL '59 hours'),
    (194, 11, 4, 4, 'This is a really bad day for Hope Harbor. You build tension in movies by the characters being relatable and putting them in peril that you can understand. This movie does this exceedingly well because you can tell just how terrified the characters are of what is going on around them. It effectively builds the tension and you get very engaged in what is happening.', TRUE, 0.84, NOW() - INTERVAL '64 hours'),
    (195, 11, 5, 5, 'Siêu phẩm Hàn Quốc đáng xem nhất rạp thời điểm hiện tại. Khuyên nên chọn suất tối để cảm nhận trọn vẹn bầu không khí kịch tính.', TRUE, 0.88, NOW() - INTERVAL '69 hours'),
    (196, 11, 6, 4, 'So many good shots. Good creature movement. Funny sudden stuff. Great camera work. Reflective car hood. Cool monster throwing stuff. Sweet driving scenes... 2.5 hours. Booooooorrrriiiiiiiiinnnnngggggggg. What were they trying to prove? They could make a super long movie with too much crap in it? Well they did. So much potential lost in repetition, meandering and...too much stuff.', TRUE, 0.84, NOW() - INTERVAL '74 hours'),
    (197, 11, 7, 3, 'For lack of a better word, Na Hong-jin''s return to the big screen offers a hopeful premise and nail-biting tension—only to squander both with bloated screen time, cut-rate CGI, and a frustrating fifth act that awkwardly attempts to lay the foundation for a future franchise after failing to stick the landing.', TRUE, 0.73, NOW() - INTERVAL '79 hours'),
    (198, 11, 8, 3, 'The first hour was genuinely fun and intense, with the comedy doing a great job of balancing the tension and keeping things entertaining. However, once the reason behind the aliens’ attack on humanity is revealed, the story starts to become confusing and loses much of its momentum. Some scenes drag on for far too long, making the pacing feel increasingly sluggish.', TRUE, 0.73, NOW() - INTERVAL '84 hours'),
    (199, 12, 20, 5, 'Huyền thoại mùa Giáng Sinh trở lại rạp quá đỉnh! Xem lại mấy cái bẫy của cậu bé Kevin trên màn ảnh rộng cùng cả rạp cười vang cảm giác vui hơn xem ở nhà gấp nhiều lần.', TRUE, 0.96, NOW() - INTERVAL '3 hours'),
    (200, 12, 21, 5, 'Nhạc phim của John Williams vang lên trong phòng chiếu ấm áp muốn rưng rưng luôn. Ký ức tuổi thơ ùa về trọn vẹn trong không khí tháng 12!', TRUE, 0.94, NOW() - INTERVAL '8 hours'),
    (201, 12, 22, 3, 'Doesn''t really work if you actually spend the time to bother thinking about it, but so long as you don''t Home Alone is a pretty good time. There''s really no likeable character, and it''s honestly pretty mean spirited, but sometimes that''s what you might need to defrag over Christmas. Final rating:★★★ - I liked it. Would personally recommend you give it a go.', TRUE, 0.73, NOW() - INTERVAL '13 hours'),
    (202, 12, 23, 5, 'Đưa cả gia đình đi xem dịp cuối tuần, từ ông bà đến các bé đều cười nghiêng ngả với hai tên trộm Harry và Marv.', TRUE, 0.92, NOW() - INTERVAL '18 hours'),
    (203, 12, 24, 4, 'Bản chiếu phục dựng hình ảnh rất trong và sắc nét, âm thanh rõ ràng. Một bộ phim vượt thời gian, xem bao nhiêu lần vẫn thấy dễ thương.', TRUE, 0.88, NOW() - INTERVAL '23 hours'),
    (204, 12, 25, 5, 'Love this movie. I was 8 when this came out. I remember being so jealous of Kevin, because I wished I could be home alone like that to do whatever I wanted.', TRUE, 0.94, NOW() - INTERVAL '28 hours'),
    (205, 12, 4, 5, 'Đoạn Kevin trò chuyện với cụ ông hàng xóm trong nhà thờ lúc nào cũng làm mình xúc động. Phim vừa hài hước vừa ấm áp tình cảm gia đình.', TRUE, 0.91, NOW() - INTERVAL '33 hours'),
    (206, 12, 5, 4, 'Rất thích sáng kiến chiếu lại phim Noel kinh điển của Cinem! Không khí trong rạp vui vẻ và gắn kết cực kỳ.', TRUE, 0.86, NOW() - INTERVAL '38 hours'),
    (207, 12, 6, 4, 'It has taken me 30 years to sit down and watch this film and I''m quite glad I finally did. I usually loathe kids movies, and the trails at the time always put me off - but Macauley Culkin is really quite a charmer in this tale of a youngster who is accidentally left at home at Christmas by his family.', TRUE, 0.84, NOW() - INTERVAL '43 hours'),
    (208, 12, 7, 5, 'Macaulay Culkin hồi nhỏ diễn quá duyên và lanh lợi. Mua vé kèm combo Giáng Sinh NOEL30 giảm giá ngồi xem phim này quá hợp lý!', TRUE, 0.93, NOW() - INTERVAL '48 hours'),
    (209, 12, 8, 4, 'Thời lượng 103 phút gọn gàng, nhịp phim vui tươi từ đầu tới cuối. Rất phù hợp cho buổi hẹn hò nhẹ nhàng mùa lễ hội.', TRUE, 0.85, NOW() - INTERVAL '53 hours'),
    (210, 12, 9, 4, 'Of course we watched this more than 20 years ago, but recently took it out of the library to watch again for a couple of reasons. One, it is ostensibly a holiday movie and we were watching a series of them. Also, a friend had just lost a loved pet and needed a silly movie to take her mind away for a couple of hours. This movie fit the bill.', TRUE, 0.84, NOW() - INTERVAL '58 hours'),
    (211, 12, 10, 5, '10/10 cho trải nghiệm hoài niệm! Cả rạp đồng loạt cười ở cảnh cái bàn ủi và lon sơn rơi trúng đầu hai tên trộm.', TRUE, 0.90, NOW() - INTERVAL '63 hours'),
    (212, 12, 11, 4, '"Home Alone" gets an enormous amount of mileage out of such a flimsy central idea which simply follows the familiar pattern of behaviour you would expect if an eight year old child was accidently left home alone. He eats junk food and he watches equally junk television programs all day.', TRUE, 0.84, NOW() - INTERVAL '68 hours'),
    (213, 12, 12, 4, 'Kevin kinda sucks but I''d lay down my life for the old man with the snow shovel. > (4/5, originally reviewed 12/23/24)', TRUE, 0.84, NOW() - INTERVAL '73 hours'),
    (214, 13, 25, 5, 'Đúng chất hành động hài giải trí bùng nổ của đạo diễn David Leitch! Mấy pha rượt đuổi và dàn dựng phi vụ cướp ngân hàng quay livestream xem cười ngất mà vẫn gay cấn.', TRUE, 0.90, NOW() - INTERVAL '5 hours'),
    (215, 13, 4, 4, 'Nicholas Hoult và Zoë Kravitz cực kỳ duyên dáng, John C. Reilly đóng đặc vụ FBI vừa ngầu vừa tấu hài. Nhịp phim nhanh, xem cuối tuần xả stress hết bài.', TRUE, 0.85, NOW() - INTERVAL '10 hours'),
    (216, 13, 5, 3, 'A group of meticulous and masked marauders are plundering banks with impunity and then posting videos of their audacious exploits online - complete with some Robin Hood style justification for their increasingly popular shenanigans. Needless to say, that cuts little ice with FBI agent "West" (John C. Reilly) who recruits disgraced programmer "Reagan" (Zoë Kravitz) to try and help him track them down.', TRUE, 0.73, NOW() - INTERVAL '15 hours'),
    (217, 13, 6, 4, 'Kịch bản châm biếm văn hóa mạng xã hội khá thông minh, mấy cú twist đấu trí giữa băng cướp và kỹ sư phần mềm khá bất ngờ.', TRUE, 0.82, NOW() - INTERVAL '20 hours'),
    (218, 13, 7, 5, 'Âm nhạc sôi động, cảnh hành động cắt dựng mượt mà không bị rối mắt. Combo bắp phô mai ngồi coi phim này là chuẩn gu giải trí!', TRUE, 0.88, NOW() - INTERVAL '25 hours'),
    (219, 13, 8, 4, 'David Leitch keeps the energy sky-high with slick heist choreography and sharp banter between Nicholas Hoult and Zoë Kravitz. Pure popcorn entertainment from start to finish.', TRUE, 0.85, NOW() - INTERVAL '30 hours'),
    (220, 13, 9, 3, 'Phim xem vui và bắt mắt nhưng một vài tình tiết cướp ngân hàng hơi phi thực tế nếu soi kỹ về mặt logic.', TRUE, 0.65, NOW() - INTERVAL '35 hours'),
    (221, 13, 10, 4, 'Anna Sawai và Pete Davidson xuất hiện tạo thêm nhiều mảng miếng hài hước bất ngờ. Màu phim rực rỡ, rất hợp đi xem nhóm bạn.', TRUE, 0.83, NOW() - INTERVAL '40 hours'),
    (222, 13, 11, 4, 'Smart, fast-paced caper that pokes fun at viral internet culture while delivering genuinely fun action set pieces. John C. Reilly steals every scene he appears in.', TRUE, 0.81, NOW() - INTERVAL '45 hours'),
    (223, 13, 12, 4, 'Trường đoạn rượt đuổi cuối phim giữa trung tâm thành phố quay đã mắt cực kỳ, âm thanh cháy nổ nghe cực phê.', TRUE, 0.80, NOW() - INTERVAL '50 hours'),
    (224, 13, 13, 5, 'Lâu rồi mới xem một phim heist vui tươi, hiện đại và nhiều năng lượng như vậy. Rất đáng bỏ tiền ra rạp cuối tuần!', TRUE, 0.87, NOW() - INTERVAL '55 hours'),
    (225, 13, 14, 3, 'Some of the heist twists stretch credibility, yet the cast charisma and snappy editing make it a very easy Friday night watch.', TRUE, 0.68, NOW() - INTERVAL '60 hours'),
    (226, 14, 8, 5, 'Phim Giáng Sinh siêu ấm áp và vui nhộn cho cả gia đình! Thấy chú Arnold Schwarzenegger đóng Ông Già Noel đi cùng Alan Ritchson là đã thấy vừa ngầu vừa hài rồi.', TRUE, 0.91, NOW() - INTERVAL '7 hours'),
    (227, 14, 9, 4, 'Không khí Noel ngập tràn rạp, Awkwafina quăng miếng hài duyên lắm. Phim nhẹ nhàng, dễ xem, mấy bé trong rạp cười khanh khách suốt buổi.', TRUE, 0.86, NOW() - INTERVAL '12 hours'),
    (228, 14, 10, 4, 'This is the holiday season so why not give this movie a chance... I don''t usually go for movies about Christmas, I am pretty sure I have outgrown that stage of my life, but Arnold and Alan are both in this one, so I figured .. why not. The humor was geared for children, which I am not, so there is that .. the action referred to was there, but once again, for children and unbelievable at best.', TRUE, 0.84, NOW() - INTERVAL '17 hours'),
    (229, 14, 11, 4, 'Ý tưởng lập đội siêu trộm để đi cứu Giáng Sinh khá mới mẻ. Kỹ xảo Bắc Cực và tuần lộc nhìn rất lung linh trên màn ảnh lớn.', TRUE, 0.83, NOW() - INTERVAL '22 hours'),
    (230, 14, 12, 5, 'Quá hợp để đi xem tháng 12 này! Mua thêm combo Noel giảm giá của Cinem rồi vào xem phim này đúng chuẩn không khí lễ hội.', TRUE, 0.88, NOW() - INTERVAL '27 hours'),
    (231, 14, 13, 2, 'Christmas movies thrive on a certain kind of magic, but even Santa Claus needs more than a familiar face and a sack full of jokes to make the season bright. The Man With The Bag has an entertaining enough premise, a welcome dose of holiday spirit, and Arnold Schwarzenegger bringing his unmistakable charisma to the festivities.', TRUE, 0.63, NOW() - INTERVAL '32 hours'),
    (232, 14, 14, 4, 'Kịch bản đơn giản, dễ đoán theo mô-típ phim lễ hội nhưng bù lại diễn xuất tung hứng của dàn sao rất duyên và giải trí.', TRUE, 0.78, NOW() - INTERVAL '37 hours'),
    (233, 14, 15, 4, 'Alan Ritchson diễn hài bất ngờ duyên dáng, đứng cạnh chú Arnold tạo nên cặp đôi lệch pha siêu đáng yêu.', TRUE, 0.84, NOW() - INTERVAL '42 hours'),
    (234, 14, 16, 4, 'A cheerful holiday heist romp that doesn''t take itself too seriously. Arnold Schwarzenegger as Santa Claus teaming up with Alan Ritchson is absurd in the best possible way.', TRUE, 0.84, NOW() - INTERVAL '47 hours'),
    (235, 14, 17, 5, 'Phim mang lại năng lượng tích cực và thông điệp gia đình ấm lòng. Rất hợp đi xem buổi tối mùa cuối năm.', TRUE, 0.89, NOW() - INTERVAL '52 hours'),
    (236, 14, 18, 3, 'Hành động nhẹ nhàng hướng tới thiếu nhi là chính, nên ai thích phim hành động nặng đô có thể thấy hơi hiền, nhưng xem giải trí Noel thì quá ổn.', TRUE, 0.67, NOW() - INTERVAL '57 hours'),
    (237, 14, 19, 4, 'Great festive visuals and plenty of laugh-out-loud moments for families. Awkwafina brings terrific comic timing throughout.', TRUE, 0.79, NOW() - INTERVAL '62 hours'),
    (238, 15, 13, 5, 'Căng thẳng đến ngạt thở suốt 106 phút! Ý tưởng bị cá nhà táng nuốt chửng tưởng điên rồ mà lên phim lại chân thực và hồi hộp đến mức mình nín thở theo nhân vật chính.', TRUE, 0.92, NOW() - INTERVAL '9 hours'),
    (239, 15, 14, 5, 'Thiết kế âm thanh dưới lòng đại dương và bên trong bụng cá voi quá đỉnh trên hệ thống loa rạp. Austin Abrams gánh gần như trọn bộ phim cực kỳ thuyết phục.', TRUE, 0.89, NOW() - INTERVAL '14 hours'),
    (240, 15, 15, 4, 'WHALEFALL takes an insane premise, keeps making it crazier, and never stops committing to it. The practical whale interior is genuinely claustrophobic, the underwater sets are magnificent, the body horror is plentiful, and the sound design is excellent from start to finish.', TRUE, 0.84, NOW() - INTERVAL '19 hours'),
    (241, 15, 16, 4, 'Vừa là phim sinh tồn nghẹt thở vừa lồng ghép tình cha con với Josh Brolin rất cảm động. Phản ứng thực tế của nhân vật khi đồng hồ oxy đếm ngược xem cực cuốn.', TRUE, 0.85, NOW() - INTERVAL '24 hours'),
    (242, 15, 17, 4, 'Đạo diễn Brian Duffield xử lý không gian hẹp rất tài tình, không hề bị nhàm chán dù bối cảnh phần lớn diễn ra trong bóng tối.', TRUE, 0.81, NOW() - INTERVAL '29 hours'),
    (243, 15, 18, 4, 'I think it''s fairly safe to say that neither Josh Brolin nor Austin Abrams are having a great 2026! If the former isn''t being attacked by zillions of zombies he''s struggling with a chronic lung disease - no good thing when you''re a pro-diver; and the latter is also having to avoid a similar grizzly fate if he is to survive long enough to end up in this film, getting swallowed up by a giant sperm whale.', TRUE, 0.84, NOW() - INTERVAL '34 hours'),
    (244, 15, 19, 3, 'Kỹ xảo và cảm giác ngột ngạt làm cực tốt, chỉ tiếc vài đoạn hồi tưởng xen vào giữa lúc cao trào hơi làm chậm nhịp hồi hộp.', TRUE, 0.67, NOW() - INTERVAL '39 hours'),
    (245, 15, 20, 5, 'Mình hơi sợ biển sâu nên xem phim này tim đập thình thịch từ phút thứ 15! Hiệu ứng âm thanh tiếng tim đập và tiếng cá voi vang vọng quá chân thực.', TRUE, 0.90, NOW() - INTERVAL '44 hours'),
    (246, 15, 21, 4, 'As someone who struggles with thalassophobia -- I found WHALEFALL immediately gripping and intense before the whale even showed up. As a harrowing survival adventure, it shares a kinship with Danny Boyle''s 127 HOURS, pitting the main character -- Jay (Austin Abrams) against the force of nature itself, in the literal belly of the beast, the third largest cetacean of the sea, the Sperm Whale.', TRUE, 0.84, NOW() - INTERVAL '49 hours'),
    (247, 15, 22, 4, 'Ai từng thích 127 Hours hay Fall chắc chắn sẽ mê kiểu phim sinh tồn một người đối đầu thiên nhiên khắc nghiệt như thế này.', TRUE, 0.83, NOW() - INTERVAL '54 hours'),
    (248, 15, 23, 4, 'Đoạn kết thoát ra khỏi đại dương thật sự vỡ òa cảm xúc. Một tác phẩm sinh tồn rất chỉn chu và đáng nhớ.', TRUE, 0.80, NOW() - INTERVAL '59 hours'),
    (249, 15, 24, 3, 'Excellent excellent sound design and story with great potential. But am I the only one who felt the flashbacks were taking me out of thr story?', TRUE, 0.73, NOW() - INTERVAL '64 hours'),
    (250, 15, 25, 2, 'Brilliantly Grotesque Concept; Appalling Script Everything about this film seemed designed to appeal to me. The horrific central survival concept; suspenseful underwater sequences in a murky abyss and an exploration of Father and Son relationships. The film handles the first two pretty well (until it doesn''t) and the third really poorly. The lead actors are very much not to blame.', TRUE, 0.63, NOW() - INTERVAL '69 hours'),
    (251, 16, 18, 5, 'Một trải nghiệm điện ảnh độc nhất vô nhị! Nathan Fielder biến câu chuyện vụ bê bối công nghệ đình đám thành tác phẩm vừa căng thẳng, vừa châm biếm đến khó lường.', TRUE, 0.93, NOW() - INTERVAL '3 hours'),
    (252, 16, 19, 5, 'Cú bẻ lái ở nửa sau khi Amanda Seyfried bước vào khung hình làm cả rạp ồ lên bất ngờ. Cách dựng phim sắc sảo, cuốn hút suốt gần 3 tiếng.', TRUE, 0.90, NOW() - INTERVAL '8 hours'),
    (253, 16, 20, 4, 'You Can See Everything is genuinely tense and deceptively riveting. It takes the audience on a remarkable journey full of outrageous revelations, and yet the biggest secrets are never revealed.', TRUE, 0.84, NOW() - INTERVAL '13 hours'),
    (254, 16, 21, 4, 'Góc nhìn đa chiều khiến người xem phải tự đặt câu hỏi đâu là sự thật, đâu là diễn xuất. Ai thích dòng phim tâm lý - tài liệu sáng tạo nhất định phải xem.', TRUE, 0.85, NOW() - INTERVAL '18 hours'),
    (255, 16, 22, 4, 'Diễn xuất và hóa trang quá chân thực, lời thoại sắc bén nhiều tầng nghĩa. Phim kết thúc mở gợi rất nhiều chủ đề để bàn luận cùng bạn bè sau khi ra khỏi rạp.', TRUE, 0.81, NOW() - INTERVAL '23 hours'),
    (256, 16, 23, 4, 'If you enjoy tidy documentaries that answer all questions and provide a definitive resolution—this isn’t the movie for you. You Can See Everything is an absorbing film that invites endless interpretation while remaining elusive about what, exactly, it wants to say.', TRUE, 0.84, NOW() - INTERVAL '28 hours'),
    (257, 16, 24, 4, 'Hơi dài một chút nhưng không hề nhàm chán nhờ lối kể chuyện thông minh và đầy bất ngờ.', TRUE, 0.78, NOW() - INTERVAL '33 hours'),
    (258, 16, 25, 5, 'Mình đã quen kiểu làm phim ''điên mà thiên tài'' của Nathan Fielder nhưng bộ phim này vẫn khiến mình ngỡ ngàng vì độ táo bạo.', TRUE, 0.91, NOW() - INTERVAL '38 hours'),
    (259, 16, 4, 5, 'give the oscar award for makeup to whoever made amanda seyfried''s lips look that disgustingly chapped during the prison reenactment you really can see everything, including the turkey jerky crust', TRUE, 0.94, NOW() - INTERVAL '43 hours'),
    (260, 16, 5, 4, 'Ranh giới giữa phim tài liệu và phim truyện bị xóa nhòa cực kỳ tài tình, xem xong thấy rợn người trước sức mạnh của truyền thông và hình ảnh cá nhân.', TRUE, 0.84, NOW() - INTERVAL '48 hours'),
    (261, 16, 6, 3, 'Ý tưởng xuất sắc và diễn xuất đỉnh, nhưng 175 phút hơi dày đặc thoại nên phù hợp với khán giả kiên nhẫn thích phân tích sâu.', TRUE, 0.68, NOW() - INTERVAL '53 hours'),
    (262, 16, 7, 4, 'Never seen a film like this and because it’s Nathan Fielder making it and utilizing his skill set we probably never will again. Truly mesmerizing from start to finish her going to jail at the halfway point was surprising and the introduction of Amanda Seyfried for the back half was incredible. The “Who’s on First” bit is fantastic and one of the best scenes I’ve seen.', TRUE, 0.84, NOW() - INTERVAL '58 hours'),
    (263, 16, 8, 2, '0/5 stars. Awful documentary for many reasons. It''s 2026 and it''s shot in 4:3, and they intentionally did this and doubled down by 16x zooming into the face of everyone being interviewed. You only see their face, no hair or neck, etc very very very punched in. No wide shots almost ever. Also in a few scenes you can see a boom mic dangling which wouldn''t have happened in 16:9. It is unwatchable IMO.', TRUE, 0.63, NOW() - INTERVAL '63 hours'),
    (264, 16, 9, 4, 'Went in expecting a documentary. Came out questioning reality, my sanity, and possibly the documentary itself. I have so many questions, and somehow the documentary has made me less qualified to answer any of them. What the actual hell!', TRUE, 0.84, NOW() - INTERVAL '68 hours'),
    (265, 17, 23, 4, 'Cách tiếp cận thảm họa xâm lược ngoài hành tinh dưới góc nhìn chuyên gia an ninh mạng khá mới mẻ và gấp gáp. Thời lượng 91 phút trôi vèo rất nhanh.', TRUE, 0.82, NOW() - INTERVAL '5 hours'),
    (266, 17, 24, 4, 'Ice Cube và Eva Longoria phối hợp ổn, nhịp phim dồn dập tạo cảm giác chạy đua với thời gian khi hệ thống mạng toàn cầu tê liệt.', TRUE, 0.78, NOW() - INTERVAL '10 hours'),
    (267, 17, 25, 3, 'Its amazing what you accomplish with a creative script, even on a limited budget. "War of the Worlds" isn''t going to win any awards but its nonetheless still quite entertaining. The notion of the whole alien invasion playing out from the control room of a US NSA surveillance agent, is novel, as is the manner in which everything is nicely brought together. The acting is decent too, so no complaints there, either.', TRUE, 0.73, NOW() - INTERVAL '15 hours'),
    (268, 17, 4, 3, 'Ý tưởng kể chuyện qua màn hình giám sát hiện đại nhưng hơi thiếu những đại cảnh hành động ngoài trời hoành tráng như bản cổ điển.', TRUE, 0.64, NOW() - INTERVAL '20 hours'),
    (269, 17, 5, 4, 'Âm thanh báo động và tín hiệu nhiễu sống động trong rạp, phù hợp xem giải trí nhanh buổi tối sau giờ làm.', TRUE, 0.76, NOW() - INTERVAL '25 hours'),
    (270, 17, 6, 2, '<em>''War of the Worlds''</em>... boy oh boy. I''ve been out of the film loop recently, but word of this disaster even reached me. I had to check it out for myself to get it watched before I got spoiled. Sometimes the internet piles in to jointly overhate a movie... this is not one of those times. What a mess, there are sadly no redeeming qualities to it. First and foremost, it takes itself way too seriously.', TRUE, 0.63, NOW() - INTERVAL '30 hours'),
    (271, 17, 7, 3, 'Phim xem ổn ở mức giải trí khoa học viễn tưởng nhẹ, một vài tình tiết công nghệ xử lý hơi đơn giản nhưng tổng thể vẫn dễ theo dõi.', TRUE, 0.62, NOW() - INTERVAL '35 hours'),
    (272, 17, 8, 4, 'Đoạn cao trào bảo vệ gia đình giữa lúc thành phố mất liên lạc khá hồi hộp. Ghế phòng 2D ở Cinem ngồi thoải mái, giá vé hợp lý.', TRUE, 0.80, NOW() - INTERVAL '40 hours'),
    (273, 17, 9, 4, 'I once watched Jake Gyllenhalle talk on the phone for 1.5 hours and I hated it. I watch Ice Cube squint at a screen and chat with friends and family for 1.5 hours and I love it. Data! They''re coming for data. They''re going to eat all our data! Why not just copy the data? Why not just set up a separate server farm where they just make an infinite RickRoll for the aliens.', TRUE, 0.84, NOW() - INTERVAL '45 hours'),
    (274, 17, 10, 3, 'Dàn diễn viên tròn vai, câu chuyện mang tính cảnh báo về sự phụ thuộc dữ liệu số khá thời sự dù cái kết hơi vội.', TRUE, 0.65, NOW() - INTERVAL '50 hours'),
    (275, 17, 11, 4, '"War of the Worlds" draws inspiration from both "Independence Day" (1996) and "Open Windows" (2014) amongst others to create this current interpretation of H.G. Wells''s classic 1898 novel.', TRUE, 0.84, NOW() - INTERVAL '55 hours'),
    (276, 17, 12, 2, 'Reports allege that the movie uses clips from real disasters and Middle East conflict zones (bombings, wildfires, military crashes) blended or overlaid with alien‑invasion CGI. This is seriously fuc%ed up! What some humans will do to make money from the suffering of others.', TRUE, 0.63, NOW() - INTERVAL '60 hours'),
    (277, 17, 13, 4, 'damn damn damn damn damn damndamn damn damndamn damn damndamn damn damndamn damn damndamn damn damndamn damn damndamn damn damndamn damn damndamn damn damndamn damn damndamn damn damndamn damn damn', TRUE, 0.84, NOW() - INTERVAL '65 hours'),
    (278, 18, 6, 5, 'Kiệt tác đoạt Cành Cọ Vàng được tái chiếu màn ảnh rộng thật sự quá quý giá! Diễn xuất rực lửa của Émilie Dequenne khiến người xem đồng cảm sâu sắc từng nhịp thở.', TRUE, 0.94, NOW() - INTERVAL '7 hours'),
    (279, 18, 7, 5, 'Lối quay máy cầm tay bám sát nhân vật của anh em đạo diễn Dardenne tạo cảm giác chân thực đến nghẹt thở. Một bộ phim nhân văn sâu sắc vượt thời gian.', TRUE, 0.90, NOW() - INTERVAL '12 hours'),
    (280, 18, 8, 5, 'Seeing the Dardenne brothers'' Palme d''Or winner restored on the big screen is an overwhelming experience. Émilie Dequenne''s fierce, unrelenting performance still feels electric decades later.', TRUE, 0.94, NOW() - INTERVAL '17 hours'),
    (281, 18, 9, 4, 'Thời lượng 95 phút cô đọng, không một chi tiết thừa, không sướt mướt ủy mị mà chạm thẳng vào trái tim người xem.', TRUE, 0.86, NOW() - INTERVAL '22 hours'),
    (282, 18, 10, 5, 'Rất cảm ơn rạp Cinem đã đưa những tác phẩm điện ảnh kinh điển châu Âu trở lại màn ảnh lớn với âm thanh và bản phục dựng sắc nét.', TRUE, 0.89, NOW() - INTERVAL '27 hours'),
    (283, 18, 11, 5, 'Zero melodrama, pure empathy. The handheld camera stays locked onto Rosetta''s struggle for dignity and never lets the audience look away.', TRUE, 0.91, NOW() - INTERVAL '32 hours'),
    (284, 18, 12, 4, 'Phim tâm lý hiện thực đậm chất nghệ thuật, hợp với những ai yêu thích điện ảnh châu Âu sâu lắng và nhiều suy ngẫm.', TRUE, 0.82, NOW() - INTERVAL '37 hours'),
    (285, 18, 13, 5, 'Khát vọng được sống một cuộc đời bình thường và có công việc tử tế của Rosetta sau hơn 25 năm vẫn nguyên vẹn tính thời sự.', TRUE, 0.91, NOW() - INTERVAL '42 hours'),
    (286, 18, 14, 4, 'Lean, urgent, and deeply humane cinema. Every minute of its tight 95-minute runtime earns its emotional weight.', TRUE, 0.85, NOW() - INTERVAL '47 hours'),
    (287, 18, 15, 4, 'Không sử dụng nhạc nền mà chỉ dùng âm thanh đời sống tự nhiên, xem trong phòng chiếu yên tĩnh cảm giác cuốn hút kỳ lạ.', TRUE, 0.84, NOW() - INTERVAL '52 hours')
ON CONFLICT (id) DO NOTHING;

SELECT setval('movie_reviews_id_seq', (SELECT MAX(id) FROM movie_reviews));

-- Synchronize exact rating_average & review_count on movies from movie_reviews
UPDATE movies m
SET
    review_count = COALESCE(stats.cnt, 0),
    rating_average = COALESCE(ROUND(stats.avg_stars::numeric, 2)::double precision, 0.0)
FROM (
    SELECT movie_id, COUNT(*)::int AS cnt, AVG(rating_stars) AS avg_stars
    FROM movie_reviews
    GROUP BY movie_id
) stats
WHERE m.id = stats.movie_id;
