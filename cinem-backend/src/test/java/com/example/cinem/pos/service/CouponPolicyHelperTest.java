package com.example.cinem.pos.service;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.pos.entity.Coupon;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CouponPolicyHelperTest {

    private final Instant now = Instant.parse("2026-11-10T10:00:00Z");

    @Test
    void percentageCouponAppliesCapAndChannelCheck() {
        Coupon coupon = Coupon.builder()
                .code("SUMMER20")
                .discountType("PERCENTAGE")
                .discountValue(20)
                .maxDiscountAmount(50000)
                .minOrderAmount(100000)
                .applicableChannels("WEB_BOOKING")
                .startsAt(now.minus(1, ChronoUnit.DAYS))
                .expiresAt(now.plus(5, ChronoUnit.DAYS))
                .usageLimit(100)
                .usedCount(10)
                .status("ACTIVE")
                .isActive(true)
                .build();

        int discount = CouponPolicyHelper.validateAndComputeDiscount(
                coupon, 300000, CouponPolicyHelper.CHANNEL_WEB_BOOKING, 42L, now);
        assertThat(discount).isEqualTo(50000); // 20% of 300k = 60k -> capped at 50k

        assertThatThrownBy(() -> CouponPolicyHelper.validateAndComputeDiscount(
                coupon, 300000, CouponPolicyHelper.CHANNEL_CONCESSION_POS, 42L, now))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("không áp dụng cho kênh");
    }

    @Test
    void scheduledAndExhaustedAndDeactivatedStatusesAreRejected() {
        Coupon scheduled = Coupon.builder()
                .code("FUTURE")
                .discountType("FIXED_AMOUNT")
                .discountValue(20000)
                .startsAt(now.plus(2, ChronoUnit.DAYS))
                .expiresAt(now.plus(10, ChronoUnit.DAYS))
                .status("SCHEDULED")
                .isActive(true)
                .build();

        assertThat(CouponPolicyHelper.computeEffectiveStatus(scheduled, now)).isEqualTo("SCHEDULED");
        assertThatThrownBy(() -> CouponPolicyHelper.validateAndComputeDiscount(scheduled, 100000, "ALL", 42L, now))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("chưa đến thời gian bắt đầu");

        Coupon exhausted = Coupon.builder()
                .code("LIMIT10")
                .discountType("FIXED_AMOUNT")
                .discountValue(20000)
                .usageLimit(10)
                .usedCount(10)
                .expiresAt(now.plus(10, ChronoUnit.DAYS))
                .status("ACTIVE")
                .isActive(true)
                .build();

        assertThat(CouponPolicyHelper.computeEffectiveStatus(exhausted, now)).isEqualTo("EXHAUSTED");
        assertThatThrownBy(() -> CouponPolicyHelper.validateAndComputeDiscount(exhausted, 100000, "ALL", 42L, now))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("hết lượt sử dụng");
    }

    @Test
    void personalLoyaltyCouponRequiresMatchingUser() {
        Coupon personal = Coupon.builder()
                .code("CNM-GOLD-123")
                .userId(42L)
                .discountType("FIXED_AMOUNT")
                .discountValue(30000)
                .expiresAt(now.plus(10, ChronoUnit.DAYS))
                .status("ACTIVE")
                .isActive(true)
                .build();

        assertThat(CouponPolicyHelper.validateAndComputeDiscount(personal, 100000, "WEB_BOOKING", 42L, now))
                .isEqualTo(30000);

        assertThatThrownBy(() -> CouponPolicyHelper.validateAndComputeDiscount(personal, 100000, "WEB_BOOKING", 99L, now))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("không thuộc về tài khoản");
    }

    @Test
    void publicCampaignCouponRequiresAuthenticatedUser() {
        Coupon campaign = Coupon.builder()
                .code("NOEL30")
                .discountType("PERCENTAGE")
                .discountValue(30)
                .minOrderAmount(80000)
                .maxDiscountAmount(50000)
                .expiresAt(now.plus(10, ChronoUnit.DAYS))
                .status("ACTIVE")
                .isActive(true)
                .build();

        assertThatThrownBy(() -> CouponPolicyHelper.validateAndComputeDiscount(
                campaign, 200000, CouponPolicyHelper.CHANNEL_WEB_BOOKING, null, now))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Vui lòng đăng nhập");
    }
}

