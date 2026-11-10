package com.example.cinem.revenue.dto;

import java.util.List;

public record PromotionCampaignSummaryDTO(
        long totalCampaigns,
        long activeCount,
        long scheduledCount,
        long exhaustedCount,
        long expiredCount,
        long deactivatedCount,
        long totalRedemptions,
        List<PromotionCampaignDTO> campaigns
) {
}

