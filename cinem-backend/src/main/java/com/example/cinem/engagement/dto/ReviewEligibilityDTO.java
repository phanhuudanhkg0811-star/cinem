package com.example.cinem.engagement.dto;

public record ReviewEligibilityDTO(
        boolean isAuthenticated,
        boolean canReview,
        boolean hasCheckedInTicket,
        boolean alreadyReviewed,
        ReviewResponseDTO existingReview,
        String reasonMessage
) {
}

