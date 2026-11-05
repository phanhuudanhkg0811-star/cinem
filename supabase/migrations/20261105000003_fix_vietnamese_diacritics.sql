-- ====================================================================
-- FIX VIETNAMESE DIACRITICS ENCODING (REPAIR SCRIPT)
-- Corrects all rows that suffered character corruption (? marks)
-- ====================================================================

-- 1. MOVIES
UPDATE movies 
SET title = 'Dune: Hành Tinh Cát - Phần Hai',
    synopsis = 'Paul Atreides hợp tác với Chani và người Fremen trong khi tìm cách trả thù những kẻ đã hủy diệt gia đình anh.'
WHERE id = 1 OR title LIKE 'Dune%';

UPDATE movies 
SET title = 'Thám Tử Conan: Ngôi Sao 5 Cánh 1 Triệu Đô',
    synopsis = 'Cuộc đối đầu kịch tính tại Hakodate giữa siêu trộm Kaito Kid và thám tử miền Tây Hattori Heiji.'
WHERE id = 2 OR title LIKE 'Th%Conan%';

UPDATE movies 
SET title = 'Spider-Man: Beyond the Spider-Verse',
    synopsis = 'Phần tiếp theo của hành trình du hành đa vũ trụ của Người Nhện Miles Morales.'
WHERE id = 3 OR title LIKE 'Spider-Man%';

-- 2. SCREENING ROOMS
UPDATE screening_rooms
SET name = 'Phòng Chiếu 01 (IMAX)'
WHERE id = 1 OR name LIKE '%01%';

UPDATE screening_rooms
SET name = 'Phòng Chiếu 02 (Standard 2D)'
WHERE id = 2 OR name LIKE '%02%';

-- 3. GENRES
UPDATE genres SET name = 'Hành Động' WHERE slug = 'hanh-dong';
UPDATE genres SET name = 'Khoa Học Viễn Tưởng' WHERE slug = 'khoa-hoc-vien-tuong';
UPDATE genres SET name = 'Hoạt Hình' WHERE slug = 'hoat-hinh';
UPDATE genres SET name = 'Kinh Dị' WHERE slug = 'kinh-di';
UPDATE genres SET name = 'Tình Cảm' WHERE slug = 'tinh-cam';
UPDATE genres SET name = 'Hài Hước' WHERE slug = 'hai-huoc';

-- 4. FNB ITEMS
UPDATE fnb_items SET item_name = 'Bắp Rang Bơ (Ngọt)' WHERE id = 8;
UPDATE fnb_items SET item_name = 'Bắp Rang Bơ (Phô Mai)' WHERE id = 9;
UPDATE fnb_items SET item_name = 'Coca-Cola Lạnh (Size L)' WHERE id = 10;
UPDATE fnb_items SET item_name = 'Combo Solo (1 Bắp Ngọt + 1 Nước)' WHERE id = 11;
UPDATE fnb_items SET item_name = 'Combo Couple (1 Bắp Lớn + 2 Nước)' WHERE id = 12;

-- 5. PRICING RULES
UPDATE pricing_rules SET rule_name = 'Phụ thu VIP Giờ Vàng' WHERE id = 1;
UPDATE pricing_rules SET rule_name = 'Phụ thu SWEETBOX' WHERE id = 2;
UPDATE pricing_rules SET rule_name = 'Phụ thu Phòng IMAX Laser' WHERE id = 3;

-- 6. KNOWLEDGE DOCUMENTS
UPDATE knowledge_documents
SET title = 'Quy định đổi trả và hoàn tiền vé',
    content = 'Vé xem phim đã thanh toán thành công qua hệ thống trực tuyến CINEM không thể hoàn tiền mặt theo chính sách rạp. Khách hàng có thể dời suất chiếu tối thiểu trước 60 phút trước giờ phim bắt đầu bằng cách liên hệ hotline 1900-CINEM.'
WHERE id = 1;

UPDATE knowledge_documents
SET title = 'Quy định phân loại độ tuổi xem phim',
    content = 'Theo quy định của Cục Điện ảnh: P: Phim phổ biến cho mọi khán giả; K: Khán giả dưới 13 tuổi xem cùng cha mẹ/người giám hộ; T13: Khán giả từ đủ 13 tuổi trở lên; T16: Khán giả từ đủ 16 tuổi trở lên; T18: Khán giả từ đủ 18 tuổi trở lên. Nhân viên có quyền kiểm tra CCCD khi soát vé.'
WHERE id = 2;

UPDATE knowledge_documents
SET title = 'Chương trình thành viên và tích lũy điểm',
    content = 'Khách hàng thành viên CINEM được tích lũy 5% tổng giá trị giao dịch thành điểm thưởng (1 điểm = 1.000 VNĐ). Điểm thưởng có thể đổi lấy bắp rang bơ, nước ngọt hoặc voucher giảm giá vé.'
WHERE id = 3;
