package com.example.cinem.ticketing.service.impl;

import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.ticketing.dto.*;
import com.example.cinem.ticketing.service.BookingService;
import com.example.cinem.ticketing.service.PaymentGatewayService;
import com.example.cinem.ticketing.service.VnPayCryptoUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentGatewayServiceImpl implements PaymentGatewayService {

    private final BookingService bookingService;

    @Value("${cinem.payment.vnpay.tmn-code:CGXZLS0Z}")
    private String vnpTmnCode;

    @Value("${cinem.payment.vnpay.hash-secret:XNBCJFAKAZQSGGTARKLGKVNPAYSECRET}")
    private String vnpHashSecret;

    @Value("${cinem.payment.vnpay.pay-url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}")
    private String vnpPayUrl;

    @Value("${cinem.payment.vnpay.return-url:http://localhost:5173/payment/callback}")
    private String vnpReturnUrl;

    @Override
    public PaymentUrlResponse createPaymentUrl(CreatePaymentUrlRequest request, Long userId) {
        log.info("Creating payment URL for showtimeId={}, paymentMethod={}, userId={}",
                request.showtimeId(), request.paymentMethod(), userId);

        String chosenMethod = request.paymentMethod() != null ? request.paymentMethod().toUpperCase() : "VNPAY";

        CreateBookingRequest bookingRequest = new CreateBookingRequest(
                request.showtimeId(),
                request.seatIds(),
                request.clientToken(),
                chosenMethod,
                request.guestName(),
                request.guestEmail(),
                request.guestPhone(),
                request.fnbItems(),
                request.couponCode()
        );

        BookingOrderResponse pending = bookingService.initiatePendingBooking(bookingRequest, userId);

        Instant expiresAt = Instant.now().plus(15, ChronoUnit.MINUTES);
        String paymentUrl;

        if ("VNPAY".equals(chosenMethod)) {
            // Build VNPAY URL
            Map<String, String> vnpParams = new HashMap<>();
            vnpParams.put("vnp_Version", "2.1.0");
            vnpParams.put("vnp_Command", "pay");
            vnpParams.put("vnp_TmnCode", vnpTmnCode);
            vnpParams.put("vnp_Amount", String.valueOf((long) pending.totalAmount() * 100L));
            vnpParams.put("vnp_CurrCode", "VND");
            vnpParams.put("vnp_TxnRef", pending.orderCode());
            vnpParams.put("vnp_OrderInfo", "Thanh toan ve xem phim Cinem " + pending.orderCode());
            vnpParams.put("vnp_OrderType", "other");
            vnpParams.put("vnp_Locale", "vn");
            vnpParams.put("vnp_ReturnUrl", vnpReturnUrl);

            String clientIp = (request.clientIp() != null && !request.clientIp().isBlank())
                    ? request.clientIp() : "127.0.0.1";
            vnpParams.put("vnp_IpAddr", clientIp);

            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
            ZonedDateTime now = ZonedDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));
            vnpParams.put("vnp_CreateDate", now.format(formatter));
            vnpParams.put("vnp_ExpireDate", now.plusMinutes(15).format(formatter));

            String hashData = VnPayCryptoUtils.buildHashData(vnpParams);
            String secureHash = VnPayCryptoUtils.hmacSHA512(vnpHashSecret, hashData);

            paymentUrl = vnpPayUrl + "?" + hashData + "&vnp_SecureHash=" + secureHash;
        } else {
            paymentUrl = "/payment/mock-checkout?orderCode=" + pending.orderCode()
                    + "&amount=" + pending.totalAmount()
                    + "&channel=" + chosenMethod;
        }

        return new PaymentUrlResponse(
                pending.orderCode(),
                paymentUrl,
                chosenMethod,
                pending.totalAmount(),
                expiresAt
        );
    }

    @Override
    public PaymentCallbackResultDTO processVnPayCallback(Map<String, String> params) {
        log.info("Processing VNPAY return callback: params={}", params);

        String orderCode = params.get("vnp_TxnRef");
        if (orderCode == null || orderCode.isBlank()) {
            return new PaymentCallbackResultDTO(null, false, null, "VNPAY", null,
                    "Thiếu tham số vnp_TxnRef trong phản hồi.", null);
        }

        boolean isValidHash = VnPayCryptoUtils.verifyChecksum(params, vnpHashSecret);
        if (!isValidHash) {
            log.error("VNPAY signature checksum mismatch for orderCode={}", orderCode);
            return new PaymentCallbackResultDTO(orderCode, false, null, "VNPAY", null,
                    "Chữ ký số không hợp lệ (Signature mismatch).", null);
        }

        String responseCode = params.get("vnp_ResponseCode");
        String transactionNo = params.get("vnp_TransactionNo");
        String amountStr = params.get("vnp_Amount");
        Long vnpAmount = parseLongSafe(amountStr);
        Integer amount = (vnpAmount != null) ? (int) (vnpAmount / 100L) : null;

        BookingOrderResponse existingOrder;
        try {
            existingOrder = bookingService.getBookingByOrderCode(orderCode);
        } catch (ResourceNotFoundException ex) {
            log.warn("VNPAY callback received for non-existent orderCode={}", orderCode);
            return new PaymentCallbackResultDTO(orderCode, false, transactionNo, "VNPAY", amount,
                    "Không tìm thấy đơn hàng tương ứng với mã giao dịch.", null);
        }

        if (vnpAmount != null && existingOrder != null) {
            long expectedVnpAmount = (long) existingOrder.totalAmount() * 100L;
            if (vnpAmount != expectedVnpAmount) {
                log.error("VNPAY callback amount mismatch for orderCode={}: expected={}, actual={}",
                        orderCode, expectedVnpAmount, vnpAmount);
                return new PaymentCallbackResultDTO(orderCode, false, transactionNo, "VNPAY", amount,
                        "Số tiền giao dịch không khớp với giá trị đơn hàng.", null);
            }
        }

        String gatewayResponseJson = mapToJson(params);

        if ("00".equals(responseCode)) {
            BookingOrderResponse completedBooking = bookingService.completePaidBooking(
                    orderCode, transactionNo, "VNPAY", gatewayResponseJson);
            return new PaymentCallbackResultDTO(
                    orderCode,
                    true,
                    transactionNo,
                    "VNPAY",
                    amount != null ? amount : completedBooking.totalAmount(),
                    "Giao dịch thanh toán thành công qua VNPAY.",
                    completedBooking
            );
        } else {
            String reason = translateVnPayCode(responseCode);
            bookingService.markPaymentFailed(orderCode, reason, transactionNo, "VNPAY", gatewayResponseJson);
            return new PaymentCallbackResultDTO(
                    orderCode,
                    false,
                    transactionNo,
                    "VNPAY",
                    amount,
                    reason,
                    null
            );
        }
    }

    @Override
    public PaymentCallbackResultDTO processMockPayment(MockPaymentCompleteRequest request) {
        log.info("Processing Mock Payment: orderCode={}, success={}, channel={}",
                request.orderCode(), request.success(), request.channel());

        String channel = (request.channel() != null && !request.channel().isBlank()) ? request.channel() : "MOCK_FALLBACK";

        if (Boolean.TRUE.equals(request.success())) {
            String mockTxnId = channel + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            String responseJson = "{\"mock\":true,\"status\":\"SUCCESS\",\"responseCode\":\"00\",\"channel\":\"" + channel + "\"}";
            BookingOrderResponse booking = bookingService.completePaidBooking(
                    request.orderCode(), mockTxnId, channel, responseJson);

            return new PaymentCallbackResultDTO(
                    request.orderCode(),
                    true,
                    mockTxnId,
                    channel,
                    booking.totalAmount(),
                    "Mô phỏng thanh toán thành công (Simulate 00).",
                    booking
            );
        } else {
            String mockTxnId = channel + "-FAIL-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            String reason = "Khách hàng đã hủy giao dịch trên cổng thanh toán (Simulate 24).";
            String responseJson = "{\"mock\":true,\"status\":\"FAILED\",\"responseCode\":\"24\",\"channel\":\"" + channel + "\"}";
            bookingService.markPaymentFailed(request.orderCode(), reason, mockTxnId, channel, responseJson);

            return new PaymentCallbackResultDTO(
                    request.orderCode(),
                    false,
                    mockTxnId,
                    channel,
                    0,
                    reason,
                    null
            );
        }
    }

    @Override
    public Map<String, String> processVnPayIpn(Map<String, String> params) {
        log.info("Processing VNPAY IPN notification: params={}", params);
        Map<String, String> response = new HashMap<>();

        String orderCode = params.get("vnp_TxnRef");
        if (orderCode == null || orderCode.isBlank()) {
            response.put("RspCode", "01");
            response.put("Message", "Order not found");
            return response;
        }

        boolean isValidHash = VnPayCryptoUtils.verifyChecksum(params, vnpHashSecret);
        if (!isValidHash) {
            log.error("VNPAY IPN checksum verification failed for orderCode={}", orderCode);
            response.put("RspCode", "97");
            response.put("Message", "Invalid Checksum");
            return response;
        }

        try {
            BookingOrderResponse existingOrder;
            try {
                existingOrder = bookingService.getBookingByOrderCode(orderCode);
            } catch (ResourceNotFoundException ex) {
                response.put("RspCode", "01");
                response.put("Message", "Order not found");
                return response;
            }

            if (existingOrder == null) {
                response.put("RspCode", "01");
                response.put("Message", "Order not found");
                return response;
            }

            Long vnpAmount = parseLongSafe(params.get("vnp_Amount"));
            long expectedVnpAmount = (long) existingOrder.totalAmount() * 100L;
            if (vnpAmount == null || vnpAmount != expectedVnpAmount) {
                log.error("VNPAY IPN amount mismatch for orderCode={}: expected={}, actual={}",
                        orderCode, expectedVnpAmount, vnpAmount);
                response.put("RspCode", "04");
                response.put("Message", "Invalid Amount");
                return response;
            }

            if ("PAID".equalsIgnoreCase(existingOrder.status())
                    || "PAYMENT_FAILED".equalsIgnoreCase(existingOrder.status())
                    || "CANCELLED".equalsIgnoreCase(existingOrder.status())) {
                response.put("RspCode", "02");
                response.put("Message", "Order already confirmed");
                return response;
            }

            String responseCode = params.get("vnp_ResponseCode");
            String transactionNo = params.get("vnp_TransactionNo");
            String gatewayResponseJson = mapToJson(params);

            if ("00".equals(responseCode)) {
                bookingService.completePaidBooking(orderCode, transactionNo, "VNPAY", gatewayResponseJson);
            } else {
                String reason = translateVnPayCode(responseCode);
                bookingService.markPaymentFailed(orderCode, reason, transactionNo, "VNPAY", gatewayResponseJson);
            }

            response.put("RspCode", "00");
            response.put("Message", "Confirm Success");
        } catch (Exception ex) {
            log.error("Error processing VNPAY IPN for orderCode={}", orderCode, ex);
            response.put("RspCode", "99");
            response.put("Message", "Unknown error");
        }

        return response;
    }

    private Long parseLongSafe(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private String translateVnPayCode(String code) {
        if (code == null) return "Giao dịch không thành công.";
        return switch (code) {
            case "00" -> "Giao dịch thành công.";
            case "07" -> "Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường).";
            case "09" -> "Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng.";
            case "10" -> "Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần.";
            case "11" -> "Đã hết hạn chờ thanh toán. Xin quý khách vui lòng thực hiện lại giao dịch.";
            case "12" -> "Thẻ/Tài khoản của khách hàng bị khóa.";
            case "13" -> "Quý khách nhập sai mật khẩu xác thực giao dịch (OTP).";
            case "24" -> "Khách hàng đã hủy giao dịch thanh toán.";
            case "51" -> "Tài khoản của quý khách không đủ số dư để thực hiện giao dịch.";
            case "65" -> "Tài khoản của Quý khách đã vượt quá hạn mức giao dịch trong ngày.";
            case "75" -> "Ngân hàng thanh toán đang bảo trì.";
            default -> "Giao dịch thanh toán thất bại. Mã lỗi: " + code;
        };
    }

    private String mapToJson(Map<String, String> map) {
        if (map == null || map.isEmpty()) return "{}";
        StringBuilder sb = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, String> entry : map.entrySet()) {
            if (!first) sb.append(",");
            first = false;
            sb.append("\"").append(escapeJson(entry.getKey())).append("\":\"")
              .append(escapeJson(entry.getValue() != null ? entry.getValue() : "")).append("\"");
        }
        sb.append("}");
        return sb.toString();
    }

    private String escapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r");
    }
}
