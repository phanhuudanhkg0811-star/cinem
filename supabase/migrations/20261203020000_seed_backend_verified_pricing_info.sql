-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261203020000_seed_backend_verified_pricing_info.sql
-- Description: Add pricing explanations based on the current pricing
--              calculation service. Exact amounts remain in the pricing tables.
--              This migration is idempotent and does not reset existing data.
-- ====================================================================

BEGIN;

WITH pricing_info(title, category, content, metadata) AS (
    VALUES
        (
            'Giá vé được tính như thế nào?',
            'PRICING_INFO',
            'Giá vé bắt đầu từ giá cơ sở của suất chiếu. Hệ thống điều chỉnh giá theo loại ghế dựa trên bảng giá cơ sở của từng loại phòng, sau đó áp dụng các quy tắc giá đang có hiệu lực theo khung giờ, ngày trong tuần, ngày lễ hoặc loại khách hàng. Quy tắc có thể là một khoản tiền cố định hoặc một tỷ lệ phần trăm. Giá cuối cùng được làm tròn đến đơn vị 1.000 đồng và không thấp hơn 0 đồng.',
            '{"updated": "2026-12-03", "source": "backend-verified", "scope": "pricing"}'::jsonb
        ),
        (
            'Giá Standard, VIP và Sweetbox khác nhau thế nào?',
            'PRICING_INFO',
            'Hệ thống lưu bảng giá cơ sở theo loại phòng 2D, 3D và IMAX, đồng thời phân biệt ghế Standard, VIP và Sweetbox. Ghế Standard là mốc tham chiếu; VIP và Sweetbox được tính theo phần chênh lệch của loại ghế trong bảng giá hiện hành. Vì quản trị viên có thể cập nhật bảng giá, không nên coi một mức tiền cố định trong tài liệu này là giá bán cuối cùng.',
            '{"updated": "2026-12-03", "source": "backend-verified", "scope": "pricing"}'::jsonb
        ),
        (
            'Phụ thu và ưu đãi được áp dụng ra sao?',
            'PRICING_INFO',
            'Các quy tắc giá đang hoạt động được kiểm tra theo điều kiện của chúng, gồm loại phòng, loại ghế, khung giờ, ngày trong tuần, ngày lễ, khoảng thời gian hiệu lực và loại khách hàng. Hệ thống chọn quy tắc phù hợp có độ ưu tiên cao nhất trong từng nhóm quy tắc. Quy tắc theo khách hàng được tính là giảm giá; các nhóm quy tắc khác được tính là phụ thu. Mức tiền thực tế cần lấy từ bảng giá và quy tắc đang hoạt động tại thời điểm đặt vé.',
            '{"updated": "2026-12-03", "source": "backend-verified", "scope": "pricing"}'::jsonb
        ),
        (
            'Thứ 3 có luôn được giảm giá không?',
            'PRICING_INFO',
            'Hệ thống không mặc định giảm giá vào thứ 3. Ưu đãi theo ngày trong tuần chỉ được áp dụng khi quản trị viên tạo và kích hoạt một quy tắc giá phù hợp. Vì vậy, hãy kiểm tra quy tắc giá hiện hành thay vì mặc định rằng mọi thứ 3 đều được giảm.',
            '{"updated": "2026-12-03", "source": "backend-verified", "scope": "pricing"}'::jsonb
        )
)
INSERT INTO knowledge_documents (title, category, content, metadata)
SELECT pricing_info.title, pricing_info.category, pricing_info.content, pricing_info.metadata
FROM pricing_info
WHERE NOT EXISTS (
    SELECT 1
    FROM knowledge_documents existing
    WHERE existing.category = pricing_info.category
      AND existing.title = pricing_info.title
);

COMMIT;
