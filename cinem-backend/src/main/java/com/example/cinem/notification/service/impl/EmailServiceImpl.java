package com.example.cinem.notification.service.impl;

import com.example.cinem.notification.service.EmailService;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.Ticket;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
@Slf4j
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Value("${cinem.mail.from:noreply@cinem.vn}")
    private String mailFrom;

    @Value("${cinem.mail.sender-name:Cinem Luxe Cinema}")
    private String senderName;

    private static final NumberFormat CURRENCY_FORMAT = NumberFormat.getInstance(new Locale("vi", "VN"));
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm - dd/MM/yyyy")
            .withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    public EmailServiceImpl(@Autowired(required = false) JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Override
    @Async
    public void sendFnbOrderReceipt(FnbOrder order) {
        if (order == null) return;

        String recipientEmail = order.getGuestEmail();
        if ((recipientEmail == null || recipientEmail.isBlank()) && order.getUser() != null) {
            recipientEmail = order.getUser().getEmail();
        }

        if (recipientEmail == null || recipientEmail.isBlank()) {
            log.info("No recipient email found for FnbOrder #{}, skipping email dispatch", order.getPosReceiptCode());
            return;
        }

        String recipientName = order.getGuestName();
        if ((recipientName == null || recipientName.isBlank()) && order.getUser() != null) {
            recipientName = order.getUser().getFullName();
        }
        if (recipientName == null || recipientName.isBlank()) {
            recipientName = "Quý Khách";
        }

        String subject = "[Cinem Luxe] Xác nhận đơn bắp nước #" + order.getPosReceiptCode();
        String htmlContent = buildFnbOrderHtml(order, recipientName);

        dispatchEmail(recipientEmail, subject, htmlContent, "FnbOrder #" + order.getPosReceiptCode());
    }

    @Override
    @Async
    public void sendBookingTicketEmail(BookingOrder order, List<Ticket> tickets) {
        if (order == null) return;

        String recipientEmail = order.getGuestEmail();
        if (recipientEmail == null || recipientEmail.isBlank()) {
            log.info("No recipient email found for BookingOrder #{}, skipping email dispatch", order.getOrderCode());
            return;
        }

        String movieTitle = order.getShowtime() != null && order.getShowtime().getMovie() != null
                ? order.getShowtime().getMovie().getTitle()
                : "Phim Chiếu Rạp";

        String subject = "[Cinem Luxe] Vé xem phim điện tử #" + order.getOrderCode() + " - " + movieTitle;
        String htmlContent = buildBookingTicketHtml(order, tickets, movieTitle);

        dispatchEmail(recipientEmail, subject, htmlContent, "BookingOrder #" + order.getOrderCode());
    }

    private void dispatchEmail(String recipient, String subject, String htmlContent, String reference) {
        if (mailSender == null) {
            log.info("=== [MOCK EMAIL SERVICE] Email dispatched for {} ===\nTo: {}\nSubject: {}\nBody: {}\n=========================================",
                    reference, recipient, subject, htmlContent);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED, StandardCharsets.UTF_8.name());

            helper.setFrom(mailFrom, senderName);
            helper.setTo(recipient);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("Email sent successfully to {} for {}", recipient, reference);
        } catch (Exception ex) {
            log.warn("Could not deliver email to {} for {} via SMTP: {}. Logging email content locally as fallback.",
                    recipient, reference, ex.getMessage());
            log.debug("Fallback email body:\n{}", htmlContent);
        }
    }

    private String buildFnbOrderHtml(FnbOrder order, String recipientName) {
        StringBuilder itemsRows = new StringBuilder();
        if (order.getOrderLines() != null) {
            for (FnbOrderLine line : order.getOrderLines()) {
                String itemName = line.getFnbItem() != null ? line.getFnbItem().getItemName() : "Món Bắp Nước";
                int unitPrice = line.getFnbItem() != null && line.getFnbItem().getUnitPrice() != null
                        ? line.getFnbItem().getUnitPrice()
                        : 0;
                int qty = line.getQuantity() != null ? line.getQuantity() : 1;
                int subtotal = line.getSubtotalPrice() != null ? line.getSubtotalPrice() : unitPrice * qty;

                itemsRows.append(String.format("""
                    <tr style="border-bottom: 1px solid #242938;">
                        <td style="padding: 12px 0; color: #f3f4f6; font-size: 14px;"><strong>%s</strong></td>
                        <td style="padding: 12px 0; color: #9ca3af; text-align: center; font-size: 14px;">x%d</td>
                        <td style="padding: 12px 0; color: #f59e0b; text-align: right; font-size: 14px; font-weight: 600;">%s đ</td>
                    </tr>
                    """, escapeHtml(itemName), qty, CURRENCY_FORMAT.format(subtotal)));
            }
        }

        String discountRow = "";
        if (order.getDiscountAmount() != null && order.getDiscountAmount() > 0) {
            discountRow = String.format("""
                <tr>
                    <td colspan="2" style="padding: 8px 0; color: #10b981; font-size: 14px;">Giảm giá voucher:</td>
                    <td style="padding: 8px 0; color: #10b981; text-align: right; font-size: 14px; font-weight: 600;">-%s đ</td>
                </tr>
                """, CURRENCY_FORMAT.format(order.getDiscountAmount()));
        }

        String totalVnd = CURRENCY_FORMAT.format(order.getTotalAmount() != null ? order.getTotalAmount() : 0);
        String createdAtStr = TIME_FORMATTER.format(order.getCreatedAt() != null ? order.getCreatedAt() : Instant.now());

        return String.format("""
            <!DOCTYPE html>
            <html lang="vi">
            <head>
                <meta charset="UTF-8">
                <title>Biên Nhận Bắp Nước Cinem Luxe</title>
            </head>
            <body style="margin: 0; padding: 0; background-color: #0b0f19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e5e7eb;">
                <div style="max-width: 600px; margin: 30px auto; background-color: #111827; border: 1px solid #232d42; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
                    <div style="background: linear-gradient(135deg, #1e293b, #0f172a); padding: 32px 28px; text-align: center; border-bottom: 2px solid #f59e0b;">
                        <h1 style="margin: 0; color: #f59e0b; font-size: 26px; letter-spacing: 2px; text-transform: uppercase;">Cinem Luxe Concession</h1>
                        <p style="margin: 6px 0 0; color: #94a3b8; font-size: 14px;">Biên nhận đơn bắp nước &amp; đồ uống</p>
                    </div>
                    <div style="padding: 28px;">
                        <p style="font-size: 15px; color: #e2e8f0; margin-top: 0;">Xin chào <strong>%s</strong>,</p>
                        <p style="font-size: 14px; color: #94a3b8; line-height: 1.6;">
                            Cảm ơn quý khách đã đặt bắp nước tại Cinem. Đơn hàng của quý khách đã được ghi nhận thành công và sẵn sàng để chuẩn bị phục vụ.
                        </p>
                        
                        <div style="background-color: #1a2234; border: 1px dashed #f59e0b; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
                            <span style="font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Mã Nhận Món Tại Quầy</span>
                            <div style="font-size: 28px; font-weight: 800; color: #fbbf24; letter-spacing: 3px; margin: 8px 0;">%s</div>
                            <span style="display: inline-block; background-color: #3b2803; color: #fbbf24; border: 1px solid #b45309; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">CHỜ NHẬN TẠI QUẦY CONCESSION</span>
                        </div>

                        <div style="margin: 20px 0;">
                            <h3 style="color: #f3f4f6; font-size: 16px; margin-bottom: 12px; border-bottom: 1px solid #242938; padding-bottom: 8px;">Chi Tiết Đơn Hàng</h3>
                            <table style="width: 100%%; border-collapse: collapse;">
                                <thead>
                                    <tr style="border-bottom: 1px solid #242938; color: #94a3b8; font-size: 12px; text-transform: uppercase;">
                                        <th style="text-align: left; padding-bottom: 8px;">Tên món</th>
                                        <th style="text-align: center; padding-bottom: 8px;">SL</th>
                                        <th style="text-align: right; padding-bottom: 8px;">Thành tiền</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    %s
                                </tbody>
                                <tfoot>
                                    %s
                                    <tr>
                                        <td colspan="2" style="padding: 16px 0 0; color: #f3f4f6; font-size: 16px; font-weight: 700;">Tổng thanh toán:</td>
                                        <td style="padding: 16px 0 0; color: #fbbf24; text-align: right; font-size: 20px; font-weight: 800;">%s đ</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        <div style="background-color: #172033; border-radius: 8px; padding: 14px; margin-top: 24px; font-size: 13px; color: #94a3b8; line-height: 1.5;">
                            <strong style="color: #f3f4f6;">💡 Hướng dẫn nhận món:</strong><br/>
                            Khi đến cụm rạp Cinem, quý khách vui lòng đến trực tiếp <strong>Quầy Bắp Nước (Concession Bar)</strong>, đọc hoặc xuất trình mã <strong>%s</strong> để nhân viên trao phần bắp nước nhanh chóng nhất.
                        </div>

                        <div style="margin-top: 24px; font-size: 12px; color: #64748b; text-align: center;">
                            Thời gian đặt hàng: %s | Phương thức: %s
                        </div>
                    </div>
                    <div style="background-color: #0d131f; padding: 18px; text-align: center; border-top: 1px solid #1e293b; font-size: 12px; color: #64748b;">
                        Cinem Luxe Cinema &bull; Hệ thống đặt vé &amp; bắp nước trực tuyến cao cấp
                    </div>
                </div>
            </body>
            </html>
            """,
            escapeHtml(recipientName),
            order.getPosReceiptCode(),
            itemsRows,
            discountRow,
            totalVnd,
            order.getPosReceiptCode(),
            createdAtStr,
            escapeHtml(order.getPaymentMethod() != null ? order.getPaymentMethod() : "MOMO")
        );
    }

    private String buildBookingTicketHtml(BookingOrder order, List<Ticket> tickets, String movieTitle) {
        String roomName = order.getShowtime() != null && order.getShowtime().getRoom() != null
                ? order.getShowtime().getRoom().getName()
                : "Phòng Chiếu Tiêu Chuẩn";
        String roomType = order.getShowtime() != null && order.getShowtime().getRoom() != null
                ? order.getShowtime().getRoom().getRoomType()
                : "2D";
        String startTimeStr = order.getShowtime() != null && order.getShowtime().getStartTime() != null
                ? TIME_FORMATTER.format(order.getShowtime().getStartTime())
                : TIME_FORMATTER.format(Instant.now());

        StringBuilder seatCodes = new StringBuilder();
        StringBuilder ticketsList = new StringBuilder();

        if (tickets != null && !tickets.isEmpty()) {
            for (Ticket t : tickets) {
                if (!seatCodes.isEmpty()) seatCodes.append(", ");
                seatCodes.append(t.getSeatCode());

                ticketsList.append(String.format("""
                    <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #232d42; font-size: 14px;">
                        <div>
                            <span style="color: #fbbf24; font-weight: 700; font-size: 16px;">Ghế %s</span>
                            <span style="color: #94a3b8; font-size: 12px; margin-left: 8px;">(Mã vé: %s)</span>
                        </div>
                        <span style="color: #f3f4f6; font-weight: 600;">%s đ</span>
                    </div>
                    """,
                    escapeHtml(t.getSeatCode()),
                    escapeHtml(t.getTicketCode()),
                    CURRENCY_FORMAT.format(t.getUnitPrice() != null ? t.getUnitPrice() : 0)
                ));
            }
        }

        String totalVnd = CURRENCY_FORMAT.format(order.getTotalAmount() != null ? order.getTotalAmount() : 0);

        return String.format("""
            <!DOCTYPE html>
            <html lang="vi">
            <head>
                <meta charset="UTF-8">
                <title>Vé Phim Điện Tử Cinem Luxe</title>
            </head>
            <body style="margin: 0; padding: 0; background-color: #0b0f19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e5e7eb;">
                <div style="max-width: 600px; margin: 30px auto; background-color: #111827; border: 1px solid #232d42; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
                    <div style="background: linear-gradient(135deg, #1e293b, #0f172a); padding: 32px 28px; text-align: center; border-bottom: 2px solid #f59e0b;">
                        <h1 style="margin: 0; color: #f59e0b; font-size: 26px; letter-spacing: 2px; text-transform: uppercase;">Cinem Luxe E-Ticket</h1>
                        <p style="margin: 6px 0 0; color: #94a3b8; font-size: 14px;">Vé Xem Phim Điện Tử &bull; Xác Nhận Đặt Chỗ Thành Công</p>
                    </div>
                    <div style="padding: 28px;">
                        <div style="background-color: #172033; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                            <span style="background-color: #f59e0b; color: #0f172a; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 4px; text-transform: uppercase;">%s</span>
                            <h2 style="color: #ffffff; font-size: 22px; margin: 10px 0 6px;">%s</h2>
                            <p style="color: #94a3b8; font-size: 14px; margin: 0 0 12px;">Định dạng: <strong style="color: #e2e8f0;">%s</strong></p>
                            
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px; border-top: 1px solid #242938; padding-top: 12px;">
                                <div>
                                    <span style="color: #64748b;">Phòng chiếu:</span><br/>
                                    <strong style="color: #f3f4f6; font-size: 14px;">%s</strong>
                                </div>
                                <div>
                                    <span style="color: #64748b;">Suất chiếu:</span><br/>
                                    <strong style="color: #fbbf24; font-size: 14px;">%s</strong>
                                </div>
                                <div>
                                    <span style="color: #64748b;">Ghế ngồi (%d vé):</span><br/>
                                    <strong style="color: #f3f4f6; font-size: 15px;">%s</strong>
                                </div>
                                <div>
                                    <span style="color: #64748b;">Mã đơn đặt vé:</span><br/>
                                    <strong style="color: #38bdf8; font-size: 14px;">%s</strong>
                                </div>
                            </div>
                        </div>

                        <div style="margin-bottom: 20px;">
                            <h3 style="color: #f3f4f6; font-size: 15px; margin-bottom: 8px;">Chi Tiết Ghế Ngồi</h3>
                            %s
                        </div>

                        <div style="display: flex; justify-content: space-between; padding: 14px 0; border-top: 2px solid #232d42; font-size: 16px;">
                            <span style="color: #f3f4f6; font-weight: 700;">Tổng thanh toán:</span>
                            <span style="color: #fbbf24; font-weight: 800; font-size: 20px;">%s đ</span>
                        </div>

                        <div style="background-color: #172033; border-radius: 8px; padding: 14px; margin-top: 16px; font-size: 13px; color: #94a3b8; line-height: 1.5;">
                            <strong style="color: #f3f4f6;">🎟️ Hướng dẫn soát vé:</strong><br/>
                            Quý khách có thể vào mục <strong>"Vé của tôi"</strong> trên website hoặc bấm vào liên kết dưới đây để xuất trình mã QR soát vé tại cửa phòng chiếu trước giờ phim bắt đầu.
                        </div>

                        <div style="text-align: center; margin-top: 24px;">
                            <a href="http://localhost:5173/my-tickets" style="display: inline-block; background-color: #f59e0b; color: #0f172a; font-weight: 700; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px;">Xem Vé &amp; In Cuống Vé Trực Tuyến</a>
                        </div>
                    </div>
                    <div style="background-color: #0d131f; padding: 18px; text-align: center; border-top: 1px solid #1e293b; font-size: 12px; color: #64748b;">
                        Cinem Luxe Cinema &bull; Trải nghiệm điện ảnh đỉnh cao
                    </div>
                </div>
            </body>
            </html>
            """,
            escapeHtml(roomType),
            escapeHtml(movieTitle),
            escapeHtml(roomType),
            escapeHtml(roomName),
            startTimeStr,
            tickets != null ? tickets.size() : 0,
            escapeHtml(seatCodes.toString()),
            order.getOrderCode(),
            ticketsList,
            totalVnd
        );
    }

    private String escapeHtml(String text) {
        if (text == null) return "";
        return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
