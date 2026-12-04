-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261203010000_seed_backend_verified_faq.sql
-- Description: Add FAQ documents based on the current ticketing backend.
--              This migration is idempotent and does not reset existing data.
-- ====================================================================

BEGIN;

WITH faq(title, category, content, metadata) AS (
    VALUES
        (
            'Sau khi thanh toán thành công, nhận vé ở đâu?',
            'FAQ',
            'Sau khi thanh toán thành công, hệ thống tạo vé điện tử kèm mã vé và mã QR. Nếu đơn hàng có địa chỉ email, vé sẽ được gửi tới địa chỉ đó. Thành viên đã đăng nhập có thể xem lại đơn hàng trong mục Vé của tôi; khi cần tra cứu, hãy chuẩn bị mã đơn hàng bắt đầu bằng CNM-.',
            '{"updated": "2026-12-02", "source": "backend-verified", "scope": "ticketing"}'::jsonb
        ),
        (
            'Mã QR không quét được thì sao?',
            'FAQ',
            'Nếu mã QR không quét được, hãy đưa mã vé cho nhân viên tại cửa phòng chiếu. Backend có luồng check-in thủ công bằng mã vé để nhân viên hỗ trợ thay cho việc quét QR. Mã QR hợp lệ phải khớp với vé, suất chiếu và ghế tương ứng.',
            '{"updated": "2026-12-02", "source": "backend-verified", "scope": "ticketing"}'::jsonb
        ),
        (
            'Đặt vé nhóm như thế nào?',
            'FAQ',
            'Khi đặt vé nhóm, hệ thống có thể tự tìm từ 2 đến 8 ghế liền nhau trong cùng một hàng. Bạn có thể chọn loại ghế ưu tiên và yêu cầu hệ thống giữ ghế trong lúc tiếp tục thanh toán. Nếu không tìm được cụm ghế phù hợp, hãy giảm số lượng ghế hoặc chọn suất chiếu khác.',
            '{"updated": "2026-12-02", "source": "backend-verified", "scope": "group-booking"}'::jsonb
        ),
        (
            'Ghế đã chọn được giữ trong bao lâu?',
            'FAQ',
            'Ghế được giữ tạm thời trên hệ thống trong 5 phút. Nếu không hoàn tất quy trình đặt vé trong thời gian này, khóa ghế sẽ hết hạn và ghế có thể được khách hàng khác chọn. Ghế đã bán sẽ được kiểm tra riêng trong cơ sở dữ liệu và không thể đặt trùng.',
            '{"updated": "2026-12-02", "source": "backend-verified", "scope": "seat-lock"}'::jsonb
        ),
        (
            'Thanh toán thất bại thì sao?',
            'FAQ',
            'Khi giao dịch thanh toán thất bại hoặc bị hủy, đơn hàng được đánh dấu PAYMENT_FAILED. Các vé tạm thời của đơn bị xóa, khóa ghế được giải phóng và đơn bắp nước liên quan bị hủy. Bạn cần thực hiện lại quy trình đặt vé và thanh toán nếu vẫn muốn mua vé.',
            '{"updated": "2026-12-02", "source": "backend-verified", "scope": "payment"}'::jsonb
        ),
        (
            'Khi nào có thể soát vé?',
            'FAQ',
            'Nhân viên có thể soát vé từ 30 phút trước giờ bắt đầu suất chiếu đến 20 phút sau giờ bắt đầu. Vé phải là vé đã phát hành, đơn hàng đã thanh toán và chưa được sử dụng. Hệ thống từ chối mã QR không hợp lệ, vé đã soát, vé chưa thanh toán hoặc suất chiếu đã bị hủy.',
            '{"updated": "2026-12-02", "source": "backend-verified", "scope": "check-in"}'::jsonb
        )
)
INSERT INTO knowledge_documents (title, category, content, metadata)
SELECT faq.title, faq.category, faq.content, faq.metadata
FROM faq
WHERE NOT EXISTS (
    SELECT 1
    FROM knowledge_documents existing
    WHERE existing.category = faq.category
      AND existing.title = faq.title
);

COMMIT;
