package com.example.cinem.engagement.dto;

import java.time.Instant;

public record ReviewResponseDTO(
        Long id,
        Long movieId,
        Long userId,
        String userName,
        String userAvatar,
        int ratingStars,
        String reviewText,
        boolean isVerifiedBuyer,
        Double sentimentScore,
        Instant createdAt
) {
}

