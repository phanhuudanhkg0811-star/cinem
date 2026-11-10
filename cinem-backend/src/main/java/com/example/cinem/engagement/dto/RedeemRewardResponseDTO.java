package com.example.cinem.engagement.dto;

import java.time.Instant;

public record RedeemRewardResponseDTO(
        String voucherCode,
        String title,
        String description,
        int pointsDeducted,
        int remainingPoints,
        Instant expiresAt
) {
}

