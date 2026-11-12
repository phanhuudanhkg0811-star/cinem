package com.example.cinem.revenue.dto;

import java.time.Instant;

public record PromotionCampaignDTO(
        Long id,
        String campaignName,
        String code,
        String description,
        String discountType,
        Integer discountValue,
        Integer minOrderAmount,
        Integer maxDiscountAmount,
        Instant startsAt,
        Instant expiresAt,
        Integer usageLimit,
        Integer usedCount,
        Integer remainingQuota,
        String applicableChannels,
        String status,
        Boolean isActive,
        String bannerUrl,
        Boolean isFeaturedHero,
        Integer displayOrder,
        String deactivationReason,
        Instant deactivatedAt,
        Long deactivatedBy,
        Instant createdAt,
        Instant updatedAt
) {
}

