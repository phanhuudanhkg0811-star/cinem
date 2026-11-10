package com.example.cinem.engagement.dto;

import java.util.Map;

public record MovieReviewSummaryDTO(
        Double averageRating,
        int totalReviews,
        Map<Integer, Long> starDistribution
) {
}

