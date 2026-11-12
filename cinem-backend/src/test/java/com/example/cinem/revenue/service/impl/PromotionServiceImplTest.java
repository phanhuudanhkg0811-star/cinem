package com.example.cinem.revenue.service.impl;

import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.repository.CouponRepository;
import com.example.cinem.revenue.dto.PromotionCampaignDTO;
import com.example.cinem.revenue.dto.PromotionCampaignRequest;
import com.example.cinem.revenue.dto.PromotionCampaignSummaryDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PromotionServiceImplTest {

    @Mock
    private CouponRepository couponRepository;

    @Mock
    private AuditLogWriter auditLogWriter;

    private PromotionServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PromotionServiceImpl(couponRepository, auditLogWriter);
    }

    @Test
    void createCampaign_setsScheduledForFutureStartAndWritesAuditLog() {
        Instant startsAt = Instant.now().plus(2, ChronoUnit.DAYS);
        Instant expiresAt = Instant.now().plus(15, ChronoUnit.DAYS);
        PromotionCampaignRequest req = new PromotionCampaignRequest(
                "Tet Holiday Promo",
                "cinemtet2027",
                "Giam 20% ve tet",
                "PERCENTAGE",
                20,
                100000,
                50000,
                startsAt,
                expiresAt,
                200,
                "WEB_BOOKING",
                "https://example.com/banner-tet.jpg",
                true,
                1
        );

        when(couponRepository.existsByCodeIgnoreCase("CINEMTET2027")).thenReturn(false);
        when(couponRepository.save(any(Coupon.class))).thenAnswer(inv -> {
            Coupon saved = inv.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        PromotionCampaignDTO dto = service.createCampaign(req, 1L);

        assertThat(dto.code()).isEqualTo("CINEMTET2027");
        assertThat(dto.status()).isEqualTo("SCHEDULED");
        assertThat(dto.applicableChannels()).isEqualTo("WEB_BOOKING");
        verify(auditLogWriter).record(eq(1L), eq("PROMOTION_CREATE"), eq("PROMOTION"), eq("10"), any());
    }

    @Test
    void createCampaign_rejectsDuplicateCodeAndInvalidRules() {
        Instant now = Instant.now();
        PromotionCampaignRequest dupReq = new PromotionCampaignRequest(
                "Summer", "CINEM20", null, "FIXED_AMOUNT", 20000, 0, null,
                now.minus(1, ChronoUnit.HOURS), now.plus(5, ChronoUnit.DAYS), 50, "ALL",
                null, false, 0);

        when(couponRepository.existsByCodeIgnoreCase("CINEM20")).thenReturn(true);
        assertThatThrownBy(() -> service.createCampaign(dupReq, 1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("đã tồn tại");

        PromotionCampaignRequest badPctReq = new PromotionCampaignRequest(
                "Invalid Pct", "BADPCT", null, "PERCENTAGE", 120, 0, null,
                now, now.plus(5, ChronoUnit.DAYS), 50, "ALL",
                null, false, 0);
        when(couponRepository.existsByCodeIgnoreCase("BADPCT")).thenReturn(false);
        assertThatThrownBy(() -> service.createCampaign(badPctReq, 1L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("1% đến 100%");
    }

    @Test
    void deactivateAndActivateCampaign_enforcesReasonAndQuotaGuards() {
        Instant now = Instant.now();
        Coupon coupon = Coupon.builder()
                .id(5L)
                .campaignName("Flash Sale")
                .code("FLASH50")
                .discountType("FIXED_AMOUNT")
                .discountValue(50000)
                .minOrderAmount(150000)
                .usageLimit(100)
                .usedCount(10)
                .startsAt(now.minus(1, ChronoUnit.DAYS))
                .expiresAt(now.plus(5, ChronoUnit.DAYS))
                .status("ACTIVE")
                .isActive(true)
                .build();

        when(couponRepository.findById(5L)).thenReturn(Optional.of(coupon));
        when(couponRepository.save(any(Coupon.class))).thenAnswer(inv -> inv.getArgument(0));

        PromotionCampaignDTO deactivated = service.deactivateCampaign(5L, "Budget ended early", 9L);
        assertThat(deactivated.status()).isEqualTo("DEACTIVATED");
        assertThat(deactivated.isActive()).isFalse();
        assertThat(deactivated.deactivationReason()).isEqualTo("Budget ended early");
        verify(auditLogWriter).record(eq(9L), eq("PROMOTION_DEACTIVATE"), eq("PROMOTION"), eq("5"), any());

        PromotionCampaignDTO reactivated = service.activateCampaign(5L, 9L);
        assertThat(reactivated.status()).isEqualTo("ACTIVE");
        assertThat(reactivated.isActive()).isTrue();
        assertThat(reactivated.deactivationReason()).isNull();
        verify(auditLogWriter).record(eq(9L), eq("PROMOTION_ACTIVATE"), eq("PROMOTION"), eq("5"), any());
    }

    @Test
    void listCampaigns_filtersByStatusAndSearch() {
        Instant now = Instant.now();
        Coupon active = Coupon.builder()
                .id(1L).campaignName("Summer").code("SUM20").discountType("PERCENTAGE").discountValue(20)
                .minOrderAmount(0).usedCount(5).usageLimit(10).applicableChannels("ALL")
                .startsAt(now.minus(1, ChronoUnit.DAYS)).expiresAt(now.plus(10, ChronoUnit.DAYS))
                .status("ACTIVE").isActive(true).build();
        Coupon deactivated = Coupon.builder()
                .id(2L).campaignName("Winter").code("WIN10").discountType("FIXED_AMOUNT").discountValue(10000)
                .minOrderAmount(0).usedCount(2).applicableChannels("CONCESSION_POS")
                .startsAt(now.minus(1, ChronoUnit.DAYS)).expiresAt(now.plus(10, ChronoUnit.DAYS))
                .status("DEACTIVATED").isActive(false).build();

        when(couponRepository.findByUserIdIsNullOrderByCreatedAtDesc()).thenReturn(List.of(active, deactivated));

        PromotionCampaignSummaryDTO summary = service.listCampaigns("ACTIVE", "sum", "WEB_BOOKING");
        assertThat(summary.totalCampaigns()).isEqualTo(2);
        assertThat(summary.activeCount()).isEqualTo(1);
        assertThat(summary.deactivatedCount()).isEqualTo(1);
        assertThat(summary.totalRedemptions()).isEqualTo(7);
        assertThat(summary.campaigns()).hasSize(1);
        assertThat(summary.campaigns().get(0).code()).isEqualTo("SUM20");
    }
}

