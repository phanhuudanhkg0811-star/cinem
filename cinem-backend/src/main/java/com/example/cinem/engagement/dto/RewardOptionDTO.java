package com.example.cinem.engagement.dto;

public record RewardOptionDTO(
        String id,
        String title,
        String description,
        int pointsCost,
        String discountType,
        int discountValue,
        int minOrderAmount,
        String badge
) {
}

