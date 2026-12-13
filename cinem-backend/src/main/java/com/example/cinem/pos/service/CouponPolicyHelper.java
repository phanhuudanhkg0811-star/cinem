package com.example.cinem.pos.service;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.pos.entity.Coupon;

import java.time.Instant;
import java.util.Arrays;

/**
 * Shared validation, status evaluation, and discount calculation for promotional campaigns
 * and loyalty coupons across Web Ticket Booking (UC04) and Concession Orders (UC16).
 */
public final class CouponPolicyHelper {

    public static final String CHANNEL_ALL = "ALL";
    public static final String CHANNEL_WEB_BOOKING = "WEB_BOOKING";
    public static final String CHANNEL_CONCESSION_POS = "CONCESSION_POS";

    public static final String STATUS_ACTIVE = "ACTIVE";
    public static final String STATUS_SCHEDULED = "SCHEDULED";
    public static final String STATUS_EXHAUSTED = "EXHAUSTED";
    public static final String STATUS_EXPIRED = "EXPIRED";
    public static final String STATUS_DEACTIVATED = "DEACTIVATED";

    public static final String MSG_LOGIN_REQUIRED =
            "Vui lòng đăng nhập tài khoản thành viên để sử dụng mã ưu đãi.";

    private CouponPolicyHelper() {
    }

    public static String alreadyRedeemedMessage(String code) {
        return "Bạn đã sử dụng mã ưu đãi '" + code + "' rồi. Mỗi tài khoản chỉ được áp dụng 1 lần.";
    }

    public static String computeEffectiveStatus(Coupon coupon, Instant now) {
        if (coupon == null) {
            return STATUS_DEACTIVATED;
        }
        String storedStatus = coupon.getStatus() != null ? coupon.getStatus().toUpperCase() : STATUS_ACTIVE;
        if (STATUS_DEACTIVATED.equals(storedStatus)) {
            return STATUS_DEACTIVATED;
        }
        int used = coupon.getUsedCount() != null ? coupon.getUsedCount() : 0;
        if (STATUS_EXHAUSTED.equals(storedStatus)
                || (coupon.getUsageLimit() != null && used >= coupon.getUsageLimit())) {
            return STATUS_EXHAUSTED;
        }
        if (!Boolean.TRUE.equals(coupon.getIsActive())) {
            return STATUS_DEACTIVATED;
        }
        if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(now)) {
            return STATUS_EXPIRED;
        }
        if (coupon.getStartsAt() != null && coupon.getStartsAt().isAfter(now)) {
            return STATUS_SCHEDULED;
        }
        return STATUS_ACTIVE;
    }

    public static boolean supportsChannel(Coupon coupon, String channel) {
        if (channel == null || channel.isBlank()) {
            return true;
        }
        String raw = coupon.getApplicableChannels();
        if (raw == null || raw.isBlank() || CHANNEL_ALL.equalsIgnoreCase(raw.trim())) {
            return true;
        }
        String normalizedTarget = channel.trim();
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .anyMatch(ch -> CHANNEL_ALL.equalsIgnoreCase(ch) || ch.equalsIgnoreCase(normalizedTarget));
    }

    public static int validateAndComputeDiscount(
            Coupon coupon,
            int orderAmount,
            String channel,
            Long userId,
            Instant now) {
        if (userId == null) {
            throw new BadRequestException(MSG_LOGIN_REQUIRED);
        }

        String code = coupon.getCode();
        String effectiveStatus = computeEffectiveStatus(coupon, now);

        switch (effectiveStatus) {
            case STATUS_DEACTIVATED ->
                throw new BadRequestException("Mã giảm giá '" + code + "' không tồn tại hoặc đã tạm ngưng áp dụng.");
            case STATUS_EXHAUSTED ->
                throw new BadRequestException("Mã khuyến mãi '" + code + "' đã hết lượt sử dụng.");
            case STATUS_SCHEDULED ->
                throw new BadRequestException("Chương trình khuyến mãi '" + code + "' chưa đến thời gian bắt đầu.");
            case STATUS_EXPIRED ->
                throw new BadRequestException("Mã giảm giá '" + code + "' đã hết hạn sử dụng.");
            default -> {
            }
        }

        if (coupon.getUserId() != null && !coupon.getUserId().equals(userId)) {
            throw new BadRequestException("Mã ưu đãi cá nhân '" + code + "' không thuộc về tài khoản của bạn.");
        }

        if (!supportsChannel(coupon, channel)) {
            throw new BadRequestException("Mã khuyến mãi '" + code + "' không áp dụng cho kênh giao dịch này.");
        }

        int minOrder = coupon.getMinOrderAmount() != null ? coupon.getMinOrderAmount() : 0;
        if (orderAmount < minOrder) {
            throw new BadRequestException(
                    "Đơn hàng chưa đạt giá trị tối thiểu " + minOrder + "đ để áp dụng mã này.");
        }

        int discount = 0;
        if ("FIXED_AMOUNT".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = coupon.getDiscountValue();
        } else if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = (int) (((long) orderAmount * coupon.getDiscountValue()) / 100L);
            if (coupon.getMaxDiscountAmount() != null && coupon.getMaxDiscountAmount() > 0
                    && discount > coupon.getMaxDiscountAmount()) {
                discount = coupon.getMaxDiscountAmount();
            }
        }

        return Math.max(0, Math.min(discount, orderAmount));
    }
}

