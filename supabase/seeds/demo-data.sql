-- ====================================================================
-- CINEM CINEMA SYSTEM - MASTER DEMO & SEED DATA (REAL TMDB CATALOG)
-- Seed Script: supabase/seeds/demo-data.sql
-- Description: Real movie catalog fetched from TMDB API (20 hot titles:
--              14 NOW_SHOWING + 6 COMING_SOON) with HD posters/backdrops,
--              official YouTube trailers, bilingual audience reviews
--              (Vietnamese-prioritized + authentic English TMDB reviews),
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
    (15, 'phuongvy@cinem.vn', '$2a$10$9oHfQHQsmETJgjhPFMdPTueYobdeRIYcDPwEa3cJ14pQeYxay/FmO', 'Đỗ Phương Vy', '0916789012', 'ROLE_CUSTOMER', 'ACTIVE', 'LOCAL');

SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- --------------------------------------------------------------------
-- 2. LOYALTY ACCOUNTS (CustomerEngagement)
-- --------------------------------------------------------------------
INSERT INTO loyalty_accounts (user_id, current_points, membership_tier) VALUES
    (4, 250, 'GOLD'),
    (5, 120, 'SILVER'),
    (6, 180, 'SILVER'),
    (7, 340, 'GOLD');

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
-- 4. MOVIES (20 Real TMDB Titles: 14 NOW_SHOWING + 6 COMING_SOON)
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
        CURRENT_DATE - INTERVAL '18 days',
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
        CURRENT_DATE - INTERVAL '15 days',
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
        'Đấu Trường Sinh Tử: Bình Minh Ngày Chiêu Quân',
        'Trở lại Panem 24 năm trước những sự kiện của Đấu Trường Sinh Tử, câu chuyện bắt đầu vào buổi sáng diễn ra Lễ Chiêu Quân lần thứ 50. Đây cũng là Huyết trường Tứ phân lần thứ hai, nơi một thế hệ vật tế mới bị đẩy vào cuộc chơi sinh tử khắc nghiệt hơn bao giờ hết.',
        159,
        CURRENT_DATE - INTERVAL '13 days',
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
        4,
        'Quái Nhân Đất Sét',
        'Bộ phim theo chân hành trình sa ngã kinh hoàng của một diễn viên triển vọng ở Hollywood khi anh dần biến thành một quái vật bị thôi thúc bởi lòng thù hận, qua đó phơi bày sự đánh mất bản ngã và nhân tính, những tàn phá của tình yêu độc hại và mặt tối của tham vọng khoa học.',
        109,
        CURRENT_DATE - INTERVAL '11 days',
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
        5,
        'Wildwood: Lời Tiên Tri Của Khu Rừng',
        'Hành trình tuyệt vọng của một cô bé nhằm cứu em trai sơ sinh mở ra một cuộc phiêu lưu kỳ ảo đầy hiểm nguy trong khu rừng cấm, nơi có những sinh vật huyền bí, đồng minh đáng mến và kẻ thù đáng gờm, với số phận của cả một vương quốc bí ẩn đang bị đe dọa.',
        132,
        CURRENT_DATE - INTERVAL '10 days',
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
        6,
        'Bí Kíp Luyện Cướp',
        'Một băng cướp ngân hàng am hiểu mạng xã hội biến những phi vụ táo tợn thành màn trình diễn gây sốt trên mạng, không biết rằng danh tiếng đang kéo họ vào tầm ngắm của một đặc vụ FBI kỳ cựu và một kỹ sư phần mềm thiên tài. Khi vòng vây siết chặt, nhóm tội phạm vẫn liều lĩnh vượt mọi giới hạn để đánh cược tất cả cho vụ cướp tham vọng nhất.',
        122,
        CURRENT_DATE - INTERVAL '9 days',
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
        7,
        'Người Đàn Ông Với Chiếc Túi',
        'Sau khi chiếc túi phép thuật của ông già Noel bị đánh cắp, ông quyết định nhờ đến danh sách những đứa trẻ hư để tìm kiếm tên trộm Vance và giúp ông lấy lại chiếc túi. Cùng với cô con gái Santa, Vance và một nhóm những kẻ lập dị sẽ phải thực hiện phi vụ trộm táo bạo nhất trong đời mình để cứu lấy Giáng Sinh.',
        114,
        CURRENT_DATE - INTERVAL '8 days',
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
        8,
        'Digger',
        'Tom Cruise vào vai Digger Rockwell - Người đàn ông quyền lực nhất thế giới. Khi một thảm họa do chính mình gây ra đang đẩy nhân loại đến bờ vực diệt vong, Digger buộc phải chạy đua với thời gian để chứng minh mình là vị cứu tinh của nhân loại.',
        129,
        CURRENT_DATE - INTERVAL '7 days',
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
        9,
        'Cá Voi Nuốt Chửng',
        'Một thợ lặn biển đang tìm kiếm hài cốt của người cha quá cố thì bị một con cá nhà táng dài 80 foot, nặng 60 tấn nuốt chửng, và chỉ còn 1 giờ để thoát ra trước khi cạn oxy. Sau khi gần như buông xuôi mạng sống, chàng trai trẻ bất ngờ tìm lại được lý do để tiếp tục sống ở nơi nguy hiểm và không tưởng nhất.',
        106,
        CURRENT_DATE - INTERVAL '6 days',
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
        10,
        'Vùng Đất Quỷ Dữ',
        'Người chuyển phát nhanh y tế Bryan vô tình thấy mình đang chiến đấu để sinh tồn khi một đêm kinh hoàng định mệnh ập xuống xung quanh anh trong hỗn loạn.',
        94,
        CURRENT_DATE - INTERVAL '5 days',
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
        11,
        'Hope: Vùng Tử Địa',
        'Tại Hope Harbor, một ngôi làng hẻo lánh nằm gần khu vực phi quân sự, cảnh sát trưởng Bum-seok đã nhận được tin báo khẩn cấp từ người dân địa phương về sự xuất hiện của một con hổ. Khi cả ngôi làng chìm trong hoảng loạn, Bum-seok ngỡ ngàng khi phát hiện một sự thật nằm ngoài sức tưởng tượng của con người.',
        157,
        CURRENT_DATE - INTERVAL '4 days',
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
        'Ám Ảnh',
        'Sau khi bẻ gãy "Liễu Ước Nguyện" thần bí để có được người mình thầm yêu, gã si tình rốt cuộc cũng cầu được ước thấy, để rồi kinh hãi nhận ra cái giá tăm tối phía sau lời ước đó.',
        109,
        CURRENT_DATE - INTERVAL '3 days',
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
        13,
        'Điểm Mù',
        'Từng được tung hô với tham vọng thay đổi thế giới công nghệ, nữ founder này lại trở thành tâm điểm của một vụ lừa đảo đình đám khiến cả thế giới chấn động. Đằng sau lời hứa táo bạo và hình ảnh hào nhoáng ấy che giấu sự thật gì?',
        175,
        CURRENT_DATE - INTERVAL '2 days',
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
        14,
        'Rosetta',
        '17 tuổi và sống chật vật cùng người mẹ nghiện rượu trong khu nhà lưu động, Rosetta ở trong một cuộc chiến sinh tồn để giữ được công việc của mình, như để không trượt vào vực thẳm của những số phận xung quanh. Máy quay cầm tay của anh em Dardenne gần như theo sát nhân vật chính suốt bộ phim, từ chối mọi khoảng lùi của sự thương hại hay phán xét, buộc người xem cảm nhận trực tiếp các diễn tiến nội tâm của Rosetta.  ‘Một kiệt tác khép lại thế kỷ 20 và mở ra thế kỷ 21 - một tác phẩm mà nội dung tôn giáo và tâm linh đã vượt lên trên bối cảnh xã hội đầy bất ổn.’ (Tran Anh Hung)',
        95,
        CURRENT_DATE - INTERVAL '1 days',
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
        15,
        'Avengers: Ngày Tận Thế',
        'Avengers: Doomsday theo chân những người hùng được yêu mến đến từ ba vũ trụ khác nhau, khi họ bị cuốn vào một hành trình va chạm sinh tử và phải đối mặt với một mối đe dọa mang tính sống còn chưa từng có trong lịch sử.',
        165,
        CURRENT_DATE + INTERVAL '5 days',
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
        16,
        'Dune: Hành Tinh Cát - Phần Ba',
        'Lấy bối cảnh gần hai thập kỷ sau khi Paul Atreides nắm quyền kiểm soát Đế chế, giờ đây, khi đã trở thành một Hoàng đế tàn nhẫn, Paul phải đối mặt với những hậu quả từ chính sự cai trị của mình. Những đồng minh cũ trở lại, những mối đe dọa mới trỗi dậy, và cả sự phản bội luôn lẩn khuất trong bóng tối. Bị ám ảnh bởi viễn cảnh Đế chế sụp đổ cùng sự trở lại của một người anh từng yêu thương, Paul bị cuốn vào một âm mưu hủy diệt - mà trung tâm của bí mật ấy lại chính là Chani. Cuộc nổi dậy dần nhen nhóm, những kẻ thù ngày một áp sát. Chính lúc này đây, Paul sẽ phải đối diện với cái giá thực sự của quyền lực, đánh đổi bằng định mệnh của những người quan trọng nhất cuộc đời anh.',
        150,
        CURRENT_DATE + INTERVAL '8 days',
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
        17,
        'Phim Angry Birds 3',
        'Red phải đối mặt với thử thách lớn nhất từ ​​trước đến nay: làm cha… trong khi vẫn phải giải cứu thế giới.',
        96,
        CURRENT_DATE + INTERVAL '12 days',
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
        18,
        'Ma Sói',
        'Lấy bối cảnh nước Anh thế kỷ XIII, câu chuyện xoay quanh một ngôi làng hẻo lánh bị một sinh vật bí ẩn săn đuổi. Khi các vụ tấn công ngày càng gia tăng, những truyền thuyết dân gian cổ xưa và mê tín dị đoan dần hòa lẫn vào hiện thực kinh hoàng. Dù chi tiết cốt truyện vẫn được giữ kín, bộ phim hứa hẹn mang đến một góc nhìn lịch sử u ám và chân thực về huyền thoại người sói.',
        120,
        CURRENT_DATE + INTERVAL '16 days',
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
        19,
        'Nhân Tạo',
        'Lấy bối cảnh trong thế giới trí tuệ nhân tạo, bộ phim hài chính kịch xoay quanh giai đoạn hỗn loạn năm 2023, khi Sam Altman bị sa thải rồi được đưa trở lại chỉ sau vài ngày. Phía sau cuộc biến động tưởng như nội bộ ấy là màn va chạm giữa quyền lực, tham vọng và tương lai của công nghệ đang làm cả thế giới thay đổi.',
        141,
        CURRENT_DATE + INTERVAL '21 days',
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
        20,
        'Lượt Chọn Sau Cùng: Câu Chuyện John Tuggle',
        'Câu chuyện có thật về John Tuggle, cầu thủ được gọi bằng biệt danh “Mr. Irrelevant” sau khi trở thành lựa chọn cuối cùng ở vòng cuối của kỳ tuyển chọn NFL năm 1983. Từ vị trí tưởng như bị lãng quên, hành trình của anh trở thành câu chuyện về nghị lực, phẩm giá và khát khao chứng minh giá trị của chính mình.',
        125,
        CURRENT_DATE + INTERVAL '28 days',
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
    (3, 1), (3, 8), (4, 4), (4, 9), (4, 2), (5, 3),
    (5, 8), (6, 1), (6, 9), (7, 10), (7, 6), (7, 1),
    (8, 6), (8, 7), (9, 9), (10, 4), (10, 2), (10, 8),
    (11, 2), (11, 9), (11, 1), (12, 4), (12, 9), (13, 1),
    (14, 7), (15, 2), (15, 1), (15, 8), (16, 2), (16, 8),
    (17, 8), (17, 3), (17, 6), (18, 4), (19, 7), (19, 6),
    (20, 7);

-- --------------------------------------------------------------------
-- 6. MOVIE AI REVIEW SUMMARIES (Initial Seed for Top Titles; UC07 refreshes dynamically)
-- --------------------------------------------------------------------
INSERT INTO review_ai_summaries (movie_id, summary_text, pros_cons_json, total_analyzed_reviews) VALUES
    (
        1,
        'The Odyssey nhận được phản hồi rất tích cực từ khán giả nhờ quy mô đại cảnh sử thi choáng ngợp của Christopher Nolan, âm thanh IMAX đỉnh cao và diễn xuất ấn tượng của dàn sao.',
        '{"pros": ["Đại cảnh biển và hình ảnh IMAX choáng ngợp", "Âm thanh vòm và nhạc nền dồn dập cuốn hút", "Diễn xuất cảm xúc ở trường đoạn trở về Ithaca"], "cons": ["Thời lượng 173 phút khá dài với khán giả thích giải trí nhẹ", "Nửa đầu nhiều tuyến nhân vật cần tập trung theo dõi"]}'::jsonb,
        8
    ),
    (
        2,
        'Người Nhện: Khởi Đầu Mới được khen ngợi là phần phim trưởng thành và giàu cảm xúc nhất của Tom Holland, cân bằng tốt giữa hành động đường phố mãn nhãn và tâm lý nhân vật.',
        '{"pros": ["Câu chuyện Peter Parker giàu chiều sâu cảm xúc", "Hành động cận chiến đường phố mượt mà", "Chemistry mới mẻ giữa Tom Holland và Sadie Sink"], "cons": ["Nhịp phim phần mở đầu hơi chậm khi thiết lập bối cảnh mới"]}'::jsonb,
        8
    ),
    (
        3,
        'Đấu Trường Sinh Tử: Bình Minh Ngày Chiêu Quân chinh phục khán giả với màn hóa thân xuất sắc của Joseph Zada trong vai Haymitch trẻ tuổi cùng đấu trường lần thứ 50 kịch tính và bi tráng.',
        '{"pros": ["Diễn xuất nổi bật của Joseph Zada và Ralph Fiennes", "Bối cảnh Capitol và Huyết trường Tứ phân hoành tráng", "Nhịp phim kịch tính dù biết trước kết cục"], "cons": ["Một số nhân vật phụ bị loại hơi nhanh"]}'::jsonb,
        7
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
-- 8. SHOWTIMES (Dynamic Non-Overlapping Schedule Across All 14 NOW_SHOWING Movies)
--   - Immediate / Today slots (IDs 1..6 preserved for UC09/UC15 demo bookings/tickets)
--   - Full rotation across all 14 NOW_SHOWING movies over Today + next 6 days (3 rooms)
-- --------------------------------------------------------------------
DO $$
DECLARE
    base_slot TIMESTAMPTZ := date_trunc('hour', NOW())
        + INTERVAL '15 minutes' * CEIL(EXTRACT(MINUTE FROM NOW()) / 15.0);
    vn_today DATE := (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE;
    d INT;
    target_date DATE;
    next_id BIGINT := 7;
    m_dur INT;
    r_id INT;
    r_price INT;
    slot_cursor TIMESTAMPTZ;
    day_end TIMESTAMPTZ;
    slot_idx INT;
    chosen_movie BIGINT;
    room1_end TIMESTAMPTZ;
    room2_end TIMESTAMPTZ;
    room3_end TIMESTAMPTZ;
BEGIN
    -- ---- Live / Today relative showtimes (IDs 1..6 preserved for demo bookings/tickets) ----
    -- ID 1: Movie 1 (The Odyssey, IMAX Room 1) -> +15m (ready for immediate UC15 check-in demo)
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 1;
    room1_end := base_slot + INTERVAL '15 minutes' + make_interval(mins => m_dur);
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (1, 1, 1, base_slot + INTERVAL '15 minutes', room1_end, 120000, 'OPEN_BOOKING');

    -- ID 2: Movie 2 (Spider-Man, 2D Room 2) -> +45m
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 2;
    room2_end := base_slot + INTERVAL '45 minutes' + make_interval(mins => m_dur);
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (2, 2, 2, base_slot + INTERVAL '45 minutes', room2_end, 90000, 'OPEN_BOOKING');

    -- ID 3: Movie 4 (Clayface, 3D Room 3) -> +1h
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 4;
    room3_end := base_slot + INTERVAL '1 hour' + make_interval(mins => m_dur);
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (3, 4, 3, base_slot + INTERVAL '1 hour', room3_end, 110000, 'OPEN_BOOKING');

    -- ID 4: Movie 3 (Hunger Games, IMAX Room 1) -> after Room 1 finishes + 20m buffer
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 3;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (4, 3, 1, room1_end + INTERVAL '20 minutes', room1_end + INTERVAL '20 minutes' + make_interval(mins => m_dur), 120000, 'OPEN_BOOKING');

    -- ID 5: Movie 5 (Wildwood, 3D Room 3) -> after Room 3 finishes + 20m buffer
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 5;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (5, 5, 3, room3_end + INTERVAL '20 minutes', room3_end + INTERVAL '20 minutes' + make_interval(mins => m_dur), 110000, 'OPEN_BOOKING');

    -- ID 6: Movie 6 (How to Rob a Bank, 2D Room 2) -> after Room 2 finishes + 20m buffer
    SELECT duration_minutes INTO m_dur FROM movies WHERE id = 6;
    INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
    VALUES (6, 6, 2, room2_end + INTERVAL '20 minutes', room2_end + INTERVAL '20 minutes' + make_interval(mins => m_dur), 90000, 'OPEN_BOOKING');

    -- ---- Next 6 days (+1 to +6 days from Vietnam today) ----
    -- Strictly non-overlapping slots across all 3 rooms covering ALL 14 NOW_SHOWING movies
    FOR d IN 1..6 LOOP
        target_date := vn_today + d;
        day_end := (target_date + TIME '22:45:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';

        FOR r_id IN 1..3 LOOP
            IF r_id = 1 THEN
                r_price := 120000;
                slot_cursor := (target_date + TIME '09:30:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';
            ELSIF r_id = 2 THEN
                r_price := 90000;
                slot_cursor := (target_date + TIME '09:00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';
            ELSE
                r_price := 110000;
                slot_cursor := (target_date + TIME '10:00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh';
            END IF;

            slot_idx := 0;
            WHILE slot_cursor <= day_end AND slot_idx < 5 LOOP
                -- Rotate smoothly through all 14 NOW_SHOWING movies (IDs 1..14)
                chosen_movie := (((d - 1) * 5 + (r_id - 1) * 4 + slot_idx) % 14) + 1;
                SELECT duration_minutes INTO m_dur FROM movies WHERE id = chosen_movie;

                INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, status)
                VALUES (
                    next_id,
                    chosen_movie,
                    r_id,
                    slot_cursor,
                    slot_cursor + make_interval(mins => m_dur),
                    r_price,
                    'OPEN_BOOKING'
                );

                next_id := next_id + 1;
                slot_idx := slot_idx + 1;
                -- Advance by duration + 20m cleaning buffer rounded up to nearest 15-minute slot
                slot_cursor := slot_cursor + make_interval(mins => (((m_dur + 34) / 15) * 15));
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
    (6, 'Bom tấn sắp chiếu', 'MOVIE', 15, NULL, 6, TRUE),
    (7, 'Sắp khởi chiếu', 'MOVIE', 16, NULL, 7, TRUE);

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
-- 14. SEED MOVIE REVIEWS & RATING STATS (Bilingual: ~75% Vietnamese + ~25% Authentic TMDB English)
-- --------------------------------------------------------------------
INSERT INTO movie_reviews (id, movie_id, user_id, rating_stars, review_text, is_verified_buyer, sentiment_score, created_at)
VALUES
    (1, 1, 7, 5, 'Siêu phẩm sử thi đúng chất Christopher Nolan! Xem bản IMAX Laser tại Cinem choáng ngợp từ đại cảnh biển Aegean đến trường đoạn đối đầu quái vật biển. Matt Damon và Tom Holland phối hợp cực kỳ ăn ý.', TRUE, 0.96, NOW() - INTERVAL '7 hours'),
    (2, 1, 8, 5, 'Âm thanh vòm và phần nhạc nền dồn dập khiến gần 3 tiếng phim trôi qua lúc nào không hay. Cảm giác xem sử thi Homer trên màn ảnh lớn thực sự khác biệt hoàn toàn.', TRUE, 0.93, NOW() - INTERVAL '14 hours'),
    (3, 1, 9, 4, 'Hình ảnh quay phim 10/10, phục trang và bối cảnh Hy Lạp cổ đại quá kỳ công. Trừ nhẹ 1 sao vì nửa đầu hơi nhiều nhân vật nên ai chưa rõ thần thoại Hy Lạp sẽ cần tập trung kỹ.', TRUE, 0.84, NOW() - INTERVAL '21 hours'),
    (4, 1, 10, 5, 'Đoạn kết Odysseus trở về Ithaca đầy cảm xúc và lắng đọng, Anne Hathaway diễn vai Penelope quá xuất thần. Xứng đáng là phim đáng ra rạp nhất năm nay.', TRUE, 0.91, NOW() - INTERVAL '28 hours'),
    (5, 1, 11, 4, 'Nhịp phim chắc tay, nhiều pha hành động đại cảnh rất thật không bị lạm dụng CGI. Ghế VIP phòng IMAX ở rạp ngồi gần 3 tiếng vẫn cực kỳ thoải mái.', TRUE, 0.80, NOW() - INTERVAL '35 hours'),
    (6, 1, 12, 3, 'Kỹ thuật làm phim và âm thanh đỉnh cao không bàn cãi, nhưng thời lượng 173 phút hơi nặng đô với khán giả thích giải trí nhẹ nhàng.', TRUE, 0.62, NOW() - INTERVAL '42 hours'),
    (7, 1, 13, 2, 'Monty Python couldn''t improve on this. Suffice to say, someone doesn''t know their classical Greek history/mythology too well. They have excavated remains from the site of Troy and undertaken facial recreations. Would it surprise anyone to know they look Greek? Would it surprise anyone, too, to know the main figures of Homer''s work, are described clearly, as Greek?', TRUE, 0.65, NOW() - INTERVAL '49 hours'),
    (8, 1, 14, 5, 'THE ODYSSEY is a maximalist, deeply faithful adaptation of Homer''s poem that somehow ends on a quiet, contemplative note despite everything it throws at you along the way.', TRUE, 0.95, NOW() - INTERVAL '56 hours'),
    (9, 2, 10, 5, 'Phần Spider-Man trưởng thành và cảm xúc nhất của Tom Holland từ trước đến giờ! Cảnh Peter một mình chống chọi giữa New York khi không còn ai nhớ tới mình thật sự rất thấm.', TRUE, 0.95, NOW() - INTERVAL '10 hours'),
    (10, 2, 11, 5, 'Hành động cận chiến đường phố siêu mượt, đúng phong cách đạo diễn Destin Daniel Cretton. Sadie Sink xuất hiện cực cuốn và tạo được chemistry mới mẻ với Tom Holland.', TRUE, 0.92, NOW() - INTERVAL '17 hours'),
    (11, 2, 12, 4, 'Phim cân bằng tốt giữa các màn đu tơ mãn nhãn và chiều sâu tâm lý của Peter Parker. Đoạn cao trào cuối phim âm thanh bùng nổ nghe sướng tai lắm.', TRUE, 0.85, NOW() - INTERVAL '24 hours'),
    (12, 2, 13, 5, 'Fan Người Nhện đi xem là mê liền! Không còn cảm giác bị nhồi nhét đa vũ trụ quá đà mà tập trung trọn vẹn vào câu chuyện của Peter. Rất đáng tiền vé!', TRUE, 0.90, NOW() - INTERVAL '31 hours'),
    (13, 2, 14, 4, 'Kỹ xảo sắc nét, nhịp phim nửa sau dồn dập nghẹt thở. Một vài đoạn đầu hơi chậm để thiết lập bối cảnh mới nhưng tổng thể vẫn cực kỳ cuốn.', TRUE, 0.82, NOW() - INTERVAL '38 hours'),
    (14, 2, 15, 4, 'Xem suất tối phòng IMAX cùng nhóm bạn, cả rạp vỗ tay rần rần ở đoạn cameo bất ngờ cuối phim. Nhớ ngồi lại xem hết after-credit nha mọi người!', TRUE, 0.78, NOW() - INTERVAL '45 hours'),
    (15, 2, 4, 4, 'SPIDER-MAN: BRAND NEW DAY had every excuse to become a bloated victory lap for the MCU’s biggest names, and instead it turns out to be the most emotionally mature, personal Peter Parker story we’ve gotten yet — one that treats its sprawling cast as tools in service of a single, aching question about isolatio...', TRUE, 0.85, NOW() - INTERVAL '52 hours'),
    (16, 2, 5, 2, 'The name "Brand New Day" is very much a misnomer, there is nothing new in this film, you''ve seen it all before. The film REALLY drags, is boring and I zoned out multiple times, the film didn''t hold my attention at all. It feels like its twice the length of its runtime it goes on, and on, and on, and on.', TRUE, 0.65, NOW() - INTERVAL '59 hours'),
    (17, 3, 13, 5, 'Quá đỉnh cho fan Đấu Trường Sinh Tử! Joseph Zada vào vai Haymitch thời trẻ xuất sắc ngoài mong đợi, vừa lém lỉnh vừa bi tráng. Huyết trường lần thứ 50 tàn khốc và kịch tính hơn hẳn các phần trước.', TRUE, 0.94, NOW() - INTERVAL '13 hours'),
    (18, 3, 14, 5, 'Bối cảnh Capitol hoa lệ đối lập với sự khốc liệt trong đấu trường được Francis Lawrence dàn dựng quá đã mắt. Ralph Fiennes và Jesse Plemons diễn xuất áp đảo từng khung hình.', TRUE, 0.91, NOW() - INTERVAL '20 hours'),
    (19, 3, 15, 4, 'Dù đã biết trước kết cục của Haymitch nhưng cách phim kể câu chuyện và xây dựng tình đồng đội vẫn khiến mình hồi hộp đến phút cuối, rưng rưng ở đoạn kết.', TRUE, 0.85, NOW() - INTERVAL '27 hours'),
    (20, 3, 4, 5, 'Âm nhạc, góc quay và màu phim đậm chất điện ảnh. 159 phút nhưng không có cảnh thừa nào, xem trên màn hình lớn cực kỳ cuốn hút.', TRUE, 0.89, NOW() - INTERVAL '34 hours'),
    (21, 3, 5, 4, 'Một tiền truyện chất lượng, giải đáp rất nhiều chi tiết đắt giá về quá khứ của Quận 12. Trừ nhẹ chút vì vài nhân vật phụ rời cuộc chơi hơi nhanh.', TRUE, 0.79, NOW() - INTERVAL '41 hours'),
    (22, 3, 6, 4, 'THE HUNGER GAMES: SUNRISE ON THE REAPING is my second favorite film in the franchise. Joseph Zada is extremely compelling in his first big lead, and the story finally turns Haymitch from a familiar archetype into a complex, tragic, oddly inspiring character.', TRUE, 0.85, NOW() - INTERVAL '48 hours'),
    (23, 3, 7, 3, 'You know that old saying about no good deed going unpunished, well rarely can that be more applicable than to poor old "Haymitch" (Joseph Zada) whose intervention at the selection for the 50th Hunger games sees him on that train en route to the Capitol arena and, we assume, certain death!', TRUE, 0.75, NOW() - INTERVAL '55 hours'),
    (24, 4, 4, 5, 'Một làn gió mới táo bạo cho vũ trụ DC! Phim đậm chất kinh dị biến đổi cơ thể (body horror) pha lẫn bi kịch tâm lý Hollywood, xem mà rợn hết cả gai ốc.', TRUE, 0.93, NOW() - INTERVAL '16 hours'),
    (25, 4, 5, 5, 'Tom Rhys Harries diễn quá nhập tâm, từ sự tuyệt vọng của một diễn viên bị hủy hoại dung mạo đến cơn cuồng nộ hóa quái vật. Hóa trang thực tế đẹp đến ám ảnh.', TRUE, 0.90, NOW() - INTERVAL '23 hours'),
    (26, 4, 6, 4, 'Không cần biết quá nhiều về Batman vẫn hiểu trọn vẹn câu chuyện độc lập này. Âm thanh kinh dị làm rất tốt, giật mình mấy pha trong phòng chiếu tối.', TRUE, 0.84, NOW() - INTERVAL '30 hours'),
    (27, 4, 7, 4, 'Bầu không khí u ám đặc trưng của Gotham được tái hiện cực chất, Naomi Ackie diễn rất tự nhiên. Khuyến nghị ai yếu tim cân nhắc vì có vài cảnh hơi rùng rợn.', TRUE, 0.80, NOW() - INTERVAL '37 hours'),
    (28, 4, 8, 3, 'Ý tưởng và hiệu ứng biến hình ấn tượng 9/10, nhưng kịch bản đoạn cuối chuyển biến tâm lý nhân vật hơi gấp một chút.', TRUE, 0.64, NOW() - INTERVAL '44 hours'),
    (29, 4, 9, 4, 'I originally thought this was a straight horror film, so I was surprised to find out it was more of a drama, but I LOVED the visual effects!', TRUE, 0.85, NOW() - INTERVAL '51 hours'),
    (30, 4, 10, 4, 'CLAYFACE is a grotesque, committed body horror villain origin story that’s refreshingly standalone. Tom Rhys Harries gives a pretty great lead performance, subtle for most of it and menacing when it counts. Naomi Ackie is good alongside him.', TRUE, 0.85, NOW() - INTERVAL '58 hours'),
    (31, 5, 7, 5, 'Kiệt tác hoạt hình stop-motion mới của nhà Laika! Từng sợi len, tán rừng rêu phong đến chuyển động của đàn quạ đều tinh xảo đến mức khó tin là làm thủ công.', TRUE, 0.96, NOW() - INTERVAL '4 hours'),
    (32, 5, 8, 5, 'Cả nhà mình đi xem ai cũng trầm trồ từ đầu đến cuối. Thế giới khu rừng Wildwood vừa huyền bí vừa ấm áp tình chị em, màu phim đẹp như tranh vẽ.', TRUE, 0.93, NOW() - INTERVAL '11 hours'),
    (33, 5, 9, 5, 'Đạo diễn Travis Knight tiếp tục giữ vững phong độ đỉnh cao sau Kubo. Nhạc phim du dương, hình ảnh sắc nét cực kỳ hợp xem cuối tuần cùng gia đình.', TRUE, 0.91, NOW() - INTERVAL '18 hours'),
    (34, 5, 10, 4, 'Đồ họa stop-motion xứng đáng tranh giải Oscar! Phần cốt truyện đoạn giữa hơi có chút phức tạp với trẻ nhỏ nhưng tổng thể vẫn rất lôi cuốn và giàu cảm xúc.', TRUE, 0.84, NOW() - INTERVAL '25 hours'),
    (35, 5, 11, 4, 'Rất thích cách phim xây dựng các nhân vật động vật cá tính và phản diện cực ngầu. Rạp Cinem chiếu màu sắc tươi và âm thanh trong trẻo.', TRUE, 0.82, NOW() - INTERVAL '32 hours'),
    (36, 5, 12, 5, 'WILDWOOD is a true masterpiece, and I don''t use that word lightly. Travis Knight and everyone at Laika spent years building, by hand, the most impressive stop-motion movie I''ve ever seen, one that deserves the "generational classic" stamp.', TRUE, 0.95, NOW() - INTERVAL '39 hours'),
    (37, 5, 13, 2, 'Technically its a marvel, but storywise it really falls flat. The stop-motion animation is so well done and fluid it looks like it could be computer generated. It must have taken an absolutely mammoth effort to create the film. The film has a painterly palette which looks gorgeous. Which is all the more shame as the characters and story let it down. The characters are less than one dimensional.', TRUE, 0.65, NOW() - INTERVAL '46 hours'),
    (38, 6, 10, 5, 'Đúng chất hành động hài giải trí bùng nổ của đạo diễn David Leitch! Mấy pha rượt đuổi và dàn dựng phi vụ cướp ngân hàng quay livestream xem cười ngất mà vẫn gay cấn.', TRUE, 0.90, NOW() - INTERVAL '7 hours'),
    (39, 6, 11, 4, 'Nicholas Hoult và Zoë Kravitz cực kỳ duyên dáng, John C. Reilly đóng đặc vụ FBI vừa ngầu vừa tấu hài. Nhịp phim nhanh, xem cuối tuần xả stress hết bài.', TRUE, 0.85, NOW() - INTERVAL '14 hours'),
    (40, 6, 12, 4, 'Kịch bản châm biếm văn hóa mạng xã hội khá thông minh, mấy cú twist đấu trí giữa băng cướp và kỹ sư phần mềm khá bất ngờ.', TRUE, 0.82, NOW() - INTERVAL '21 hours'),
    (41, 6, 13, 5, 'Âm nhạc sôi động, cảnh hành động cắt dựng mượt mà không bị rối mắt. Combo bắp phô mai ngồi coi phim này là chuẩn gu giải trí!', TRUE, 0.88, NOW() - INTERVAL '28 hours'),
    (42, 6, 14, 3, 'Phim xem vui và bắt mắt nhưng một vài tình tiết cướp ngân hàng hơi phi thực tế nếu soi kỹ về mặt logic.', TRUE, 0.65, NOW() - INTERVAL '35 hours'),
    (43, 6, 15, 3, 'A group of meticulous and masked marauders are plundering banks with impunity and then posting videos of their audacious exploits online - complete with some Robin Hood style justification for their increasingly popular shenanigans. Needless to say, that cuts little ice with FBI agent "West" (John C. Reilly) who recruits disgraced programmer "Reagan" (Zoë Kravitz) to try and help him track them down.', TRUE, 0.75, NOW() - INTERVAL '42 hours'),
    (44, 7, 13, 5, 'Phim Giáng Sinh siêu ấm áp và vui nhộn cho cả gia đình! Thấy chú Arnold Schwarzenegger đóng Ông Già Noel đi cùng Alan Ritchson là đã thấy vừa ngầu vừa hài rồi.', TRUE, 0.91, NOW() - INTERVAL '10 hours'),
    (45, 7, 14, 4, 'Không khí Noel ngập tràn rạp, Awkwafina quăng miếng hài duyên lắm. Phim nhẹ nhàng, dễ xem, mấy bé trong rạp cười khanh khách suốt buổi.', TRUE, 0.86, NOW() - INTERVAL '17 hours'),
    (46, 7, 15, 4, 'Ý tưởng lập đội siêu trộm để đi cứu Giáng Sinh khá mới mẻ. Kỹ xảo Bắc Cực và tuần lộc nhìn rất lung linh trên màn ảnh lớn.', TRUE, 0.83, NOW() - INTERVAL '24 hours'),
    (47, 7, 4, 5, 'Quá hợp để đi xem tháng 12 này! Mua thêm combo Noel giảm giá của Cinem rồi vào xem phim này đúng chuẩn không khí lễ hội.', TRUE, 0.88, NOW() - INTERVAL '31 hours'),
    (48, 7, 5, 4, 'Kịch bản đơn giản, dễ đoán theo mô-típ phim lễ hội nhưng bù lại diễn xuất tung hứng của dàn sao rất duyên và giải trí.', TRUE, 0.78, NOW() - INTERVAL '38 hours'),
    (49, 7, 6, 4, 'This is the holiday season so why not give this movie a chance... I don''t usually go for movies about Christmas, I am pretty sure I have outgrown that stage of my life, but Arnold and Alan are both in this one, so I figured .. why not. The humor was geared for children, which I am not, so there is that .. the action referred to was there, but once again, for children and unbelievable at best.', TRUE, 0.85, NOW() - INTERVAL '45 hours'),
    (50, 7, 7, 2, 'Christmas movies thrive on a certain kind of magic, but even Santa Claus needs more than a familiar face and a sack full of jokes to make the season bright. The Man With The Bag has an entertaining enough premise, a welcome dose of holiday spirit, and Arnold Schwarzenegger bringing his unmistakable charisma to the festivities.', TRUE, 0.65, NOW() - INTERVAL '52 hours'),
    (51, 8, 4, 5, 'Màn lột xác ngoạn mục của Tom Cruise dưới bàn tay đạo diễn Alejandro G. Iñárritu! Không còn là điệp viên giải cứu thế giới quen thuộc mà là một vai diễn châm biếm điên rồ và đầy chiều sâu.', TRUE, 0.93, NOW() - INTERVAL '13 hours'),
    (52, 8, 5, 5, 'Góc máy one-shot đặc trưng của Iñárritu quay đẹp đến nghẹt thở, kết hợp hài đen (dark comedy) sắc sảo châm biếm giới tỷ phú quyền lực.', TRUE, 0.90, NOW() - INTERVAL '20 hours'),
    (53, 8, 6, 4, 'Dàn diễn viên phụ như Riz Ahmed, John Goodman và Sandra Hüller ai cũng diễn chắc tay. Phim ồn ào, hỗn loạn một cách có chủ đích và rất đáng suy ngẫm.', TRUE, 0.84, NOW() - INTERVAL '27 hours'),
    (54, 8, 7, 4, 'Nhịp phim dồn dập như tàu lượn siêu tốc, Tom Cruise chứng minh khả năng diễn xuất cực đa dạng. Một tác phẩm khác biệt hẳn mặt bằng bom tấn thông thường.', TRUE, 0.80, NOW() - INTERVAL '34 hours'),
    (55, 8, 8, 3, 'Phong cách hài đen hơi kén người xem, đoạn giữa hơi dồn dập lời thoại nhưng cái kết để lại dư âm rất mạnh.', TRUE, 0.66, NOW() - INTERVAL '41 hours'),
    (56, 8, 9, 4, 'I got early access to this movie and this movie was absolute banger i don''t care what people say this is one of the best Tom cruise movies ever Absolute Cinema🙌🏻', TRUE, 0.85, NOW() - INTERVAL '48 hours'),
    (57, 8, 10, 3, 'Some movies seem destined for mixed reactions. That may be somewhat apparent before their release, but it invariably surfaces once in distribution. And it would seem to be very much the case with the latest and long-awaited release from writer-director Alejandro G. Iñárritu, a project that has been heavily promoted for some time.', TRUE, 0.75, NOW() - INTERVAL '55 hours'),
    (58, 9, 7, 5, 'Căng thẳng đến ngạt thở suốt 106 phút! Ý tưởng bị cá nhà táng nuốt chửng tưởng điên rồ mà lên phim lại chân thực và hồi hộp đến mức mình nín thở theo nhân vật chính.', TRUE, 0.92, NOW() - INTERVAL '16 hours'),
    (59, 9, 8, 5, 'Thiết kế âm thanh dưới lòng đại dương và bên trong bụng cá voi quá đỉnh trên hệ thống loa rạp. Austin Abrams gánh gần như trọn bộ phim cực kỳ thuyết phục.', TRUE, 0.89, NOW() - INTERVAL '23 hours'),
    (60, 9, 9, 4, 'Vừa là phim sinh tồn nghẹt thở vừa lồng ghép tình cha con với Josh Brolin rất cảm động. Phản ứng thực tế của nhân vật khi đồng hồ oxy đếm ngược xem cực cuốn.', TRUE, 0.85, NOW() - INTERVAL '30 hours'),
    (61, 9, 10, 4, 'Đạo diễn Brian Duffield xử lý không gian hẹp rất tài tình, không hề bị nhàm chán dù bối cảnh phần lớn diễn ra trong bóng tối.', TRUE, 0.81, NOW() - INTERVAL '37 hours'),
    (62, 9, 11, 3, 'Kỹ xảo và cảm giác ngột ngạt làm cực tốt, chỉ tiếc vài đoạn hồi tưởng xen vào giữa lúc cao trào hơi làm chậm nhịp hồi hộp.', TRUE, 0.67, NOW() - INTERVAL '44 hours'),
    (63, 9, 12, 4, 'WHALEFALL takes an insane premise, keeps making it crazier, and never stops committing to it. The practical whale interior is genuinely claustrophobic, the underwater sets are magnificent, the body horror is plentiful, and the sound design is excellent from start to finish.', TRUE, 0.85, NOW() - INTERVAL '51 hours'),
    (64, 9, 13, 4, 'I think it''s fairly safe to say that neither Josh Brolin nor Austin Abrams are having a great 2026! If the former isn''t being attacked by zillions of zombies he''s struggling with a chronic lung disease - no good thing when you''re a pro-diver; and the latter is also having to avoid a similar grizzly fate if he is to survive long enough to end up in this film, getting swallowed up by a giant sperm whale.', TRUE, 0.85, NOW() - INTERVAL '58 hours'),
    (65, 10, 10, 5, 'Cuối cùng cũng có một bản phim Resident Evil nắm trọn cái hồn kinh dị sinh tồn của game gốc! Zach Cregger xây dựng bầu không khí rợn người trong đêm ở Raccoon City quá xuất sắc.', TRUE, 0.93, NOW() - INTERVAL '4 hours'),
    (66, 10, 11, 5, 'Không cần nhồi nhét quá nhiều nhân vật cũ mà kể câu chuyện mới cực kỳ cuốn hút qua góc nhìn người giao hàng y tế. Nhiều cảnh jumpscare làm cả rạp hét ầm lên!', TRUE, 0.90, NOW() - INTERVAL '11 hours'),
    (67, 10, 12, 4, 'Âm thanh trong rạp nghe từng tiếng bước chân và tiếng gầm trong bóng tối siêu rùng rợn. Austin Abrams diễn xuất rất tự nhiên, dễ đồng cảm.', TRUE, 0.85, NOW() - INTERVAL '18 hours'),
    (68, 10, 13, 4, 'Thời lượng 94 phút gọn gàng, vào thẳng tâm bão không dài dòng lê thê. Rất hợp cho hội bạn mê phim zombie và kinh dị sinh tồn.', TRUE, 0.82, NOW() - INTERVAL '25 hours'),
    (69, 10, 14, 3, 'Nửa đầu không khí căng thẳng 10/10, nửa sau chuyển sang hành động hơi nhanh và pha chút hài đen khá lạ so với kỳ vọng ban đầu.', TRUE, 0.65, NOW() - INTERVAL '32 hours'),
    (70, 10, 15, 4, 'This film is good, i really like the cast and the trame. This film have some problem in the second part of the film. The finale scene is bad. I can accepted that if you tell me there is going to be another movie. But this film is still good.', TRUE, 0.85, NOW() - INTERVAL '39 hours'),
    (71, 10, 4, 4, 'Zach Cregger takes Capcom''s zombie-outbreak survival horror and does exactly what a video game adaptation should do: capture the feeling of the games instead of slavishly recreating cutscenes.', TRUE, 0.85, NOW() - INTERVAL '46 hours'),
    (72, 11, 13, 5, 'Đạo diễn Na Hong-jin (The Wailing) trở lại chưa bao giờ làm người xem thất vọng! Không khí làng chài biên giới u ám, bí ẩn và càng về sau càng bùng nổ quy mô ngoài sức tưởng tượng.', TRUE, 0.94, NOW() - INTERVAL '7 hours'),
    (73, 11, 14, 5, 'Hwang Jung-min và Jo In-sung diễn quá đỉnh, thêm sự góp mặt bất ngờ của Michael Fassbender và Alicia Vikander tạo nên cảm giác điện ảnh tầm cỡ quốc tế.', TRUE, 0.91, NOW() - INTERVAL '14 hours'),
    (74, 11, 15, 4, 'Cách phim dẫn dắt từ tin đồn có hổ trong làng sang thảm họa khoa học viễn tưởng cực kỳ mượt mà, kỹ xảo và âm thanh bùng nổ đã mắt.', TRUE, 0.85, NOW() - INTERVAL '21 hours'),
    (75, 11, 4, 4, 'Mạch phim căng thẳng dần đều, diễn biến tâm lý đám đông rất chân thực kiểu điện ảnh Hàn Quốc. Phim dài 157 phút nhưng cuốn từng phân cảnh.', TRUE, 0.81, NOW() - INTERVAL '28 hours'),
    (76, 11, 5, 3, 'Phần hành động và hình ảnh ấn tượng, nhưng cái kết mở để ngỏ cho phần sau làm mình hơi hụt hẫng nhẹ lúc đèn rạp bật sáng.', TRUE, 0.64, NOW() - INTERVAL '35 hours'),
    (77, 11, 6, 2, 'An old saying maintains “Never put the cart before the horse,” an observation whose implications should be obvious. That applies in filmmaking, too: When a standalone production is thought to be the inspiration for a new franchise, the creators need to be careful not to get ahead of themselves.', TRUE, 0.65, NOW() - INTERVAL '42 hours'),
    (78, 11, 7, 3, 'The discovery of a badly mauled cow is quite perplexing for the local police chief (Hwang Jung-min), especially when a few of his wise-cracking citizens suggest it might have been caused by a marauding tiger! It doesn''t take him long to realise that whatever it is, it''s a great deal bigger and more menacing than a cat as he returns to town and finds scenes of death and destruction with gunfire sounding regularly.', TRUE, 0.75, NOW() - INTERVAL '49 hours'),
    (79, 12, 4, 5, 'Phim kinh dị tâm lý bất ngờ nhất năm! Kinh phí nhỏ nhưng cách đạo diễn Curry Barker tạo cảm giác rờn rợn, ám ảnh tâm trí hay hơn hẳn nhiều bom tấn kinh dị lớn.', TRUE, 0.92, NOW() - INTERVAL '10 hours'),
    (80, 12, 5, 5, 'Ý tưởng về chiếc Liễu Ước Nguyện vừa tò mò vừa đáng sợ. Phim không lạm dụng hù dọa rẻ tiền mà đánh thẳng vào nỗi sợ bị theo dõi và cái giá của sự ích kỷ.', TRUE, 0.89, NOW() - INTERVAL '17 hours'),
    (81, 12, 6, 4, 'Diễn xuất của Michael Johnston và Inde Navarrette rất tròn vai, càng về cuối sự rùng rợn càng leo thang khiến mình ngồi dính vào ghế.', TRUE, 0.85, NOW() - INTERVAL '24 hours'),
    (82, 12, 7, 4, 'Bầu không khí ngột ngạt, quay phim khéo léo tận dụng khoảng tối cực kỳ hiệu quả. Đi xem buổi tối với người yêu là đúng bài!', TRUE, 0.80, NOW() - INTERVAL '31 hours'),
    (83, 12, 8, 3, 'Kịch bản sáng tạo và nhiều cảnh lạnh sống lưng, nhưng có một nhân vật phụ tính cách hơi ồn ào làm giảm chút không khí căng thẳng.', TRUE, 0.66, NOW() - INTERVAL '38 hours'),
    (84, 12, 9, 3, 'Curry Barker has crafted something mostly special for an almost non-existent budget. The story is compelling, the acting is solid, and Obsession feels like a breath of fresh air in comparison to similar horror films. However, it’s disappointing that one shrill character trait nearly ruins the entire film.', TRUE, 0.75, NOW() - INTERVAL '45 hours'),
    (85, 12, 10, 4, '"Bear" (Michael Johnston) has a crush on his pal "Nikki" (Inde Navarrette) but it''s a love that dare not speak it''s name. He hasn''t the courage to even ask her out! When she decides that she has had enough of their two-horse town and wants to move away, he decides to buy her a gift and alights on a "make a wish" toy. Make your wish and it will come true as surely as if it were rubbed out on that lamp of "Aladdin".', TRUE, 0.85, NOW() - INTERVAL '52 hours'),
    (86, 13, 7, 5, 'Một trải nghiệm điện ảnh độc nhất vô nhị! Nathan Fielder biến câu chuyện vụ bê bối công nghệ đình đám thành tác phẩm vừa căng thẳng, vừa châm biếm đến khó lường.', TRUE, 0.93, NOW() - INTERVAL '13 hours'),
    (87, 13, 8, 5, 'Cú bẻ lái ở nửa sau khi Amanda Seyfried bước vào khung hình làm cả rạp ồ lên bất ngờ. Cách dựng phim sắc sảo, cuốn hút suốt gần 3 tiếng.', TRUE, 0.90, NOW() - INTERVAL '20 hours'),
    (88, 13, 9, 4, 'Góc nhìn đa chiều khiến người xem phải tự đặt câu hỏi đâu là sự thật, đâu là diễn xuất. Ai thích dòng phim tâm lý - tài liệu sáng tạo nhất định phải xem.', TRUE, 0.85, NOW() - INTERVAL '27 hours'),
    (89, 13, 10, 4, 'Diễn xuất và hóa trang quá chân thực, lời thoại sắc bén nhiều tầng nghĩa. Phim kết thúc mở gợi rất nhiều chủ đề để bàn luận cùng bạn bè sau khi ra khỏi rạp.', TRUE, 0.81, NOW() - INTERVAL '34 hours'),
    (90, 13, 11, 4, 'Hơi dài một chút nhưng không hề nhàm chán nhờ lối kể chuyện thông minh và đầy bất ngờ.', TRUE, 0.78, NOW() - INTERVAL '41 hours'),
    (91, 13, 12, 4, 'You Can See Everything is genuinely tense and deceptively riveting. It takes the audience on a remarkable journey full of outrageous revelations, and yet the biggest secrets are never revealed.', TRUE, 0.85, NOW() - INTERVAL '48 hours'),
    (92, 13, 13, 4, 'If you enjoy tidy documentaries that answer all questions and provide a definitive resolution—this isn’t the movie for you. You Can See Everything is an absorbing film that invites endless interpretation while remaining elusive about what, exactly, it wants to say.', TRUE, 0.85, NOW() - INTERVAL '55 hours'),
    (93, 14, 10, 5, 'Kiệt tác đoạt Cành Cọ Vàng được tái chiếu màn ảnh rộng thật sự quá quý giá! Diễn xuất rực lửa của Émilie Dequenne khiến người xem đồng cảm sâu sắc từng nhịp thở.', TRUE, 0.94, NOW() - INTERVAL '16 hours'),
    (94, 14, 11, 5, 'Lối quay máy cầm tay bám sát nhân vật của anh em đạo diễn Dardenne tạo cảm giác chân thực đến nghẹt thở. Một bộ phim nhân văn sâu sắc vượt thời gian.', TRUE, 0.90, NOW() - INTERVAL '23 hours'),
    (95, 14, 12, 4, 'Thời lượng 95 phút cô đọng, không một chi tiết thừa, không sướt mướt ủy mị mà chạm thẳng vào trái tim người xem.', TRUE, 0.86, NOW() - INTERVAL '30 hours'),
    (96, 14, 13, 5, 'Rất cảm ơn rạp Cinem đã đưa những tác phẩm điện ảnh kinh điển châu Âu trở lại màn ảnh lớn với âm thanh và bản phục dựng sắc nét.', TRUE, 0.89, NOW() - INTERVAL '37 hours'),
    (97, 14, 14, 4, 'Phim tâm lý hiện thực đậm chất nghệ thuật, hợp với những ai yêu thích điện ảnh châu Âu sâu lắng và nhiều suy ngẫm.', TRUE, 0.82, NOW() - INTERVAL '44 hours')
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
