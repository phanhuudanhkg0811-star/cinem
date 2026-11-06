package com.example.cinem.engagement.dto;

import java.util.List;

public record LoyaltyProfileResponseDTO(
        Long userId,
        String fullName,
        String email,
        String phoneNumber,
        String membershipTier,
        int currentPoints,
        String nextTier,
        int pointsToNextTier,
        int progressPercentage,
        List<String> tierBenefits,
        List<RewardOptionDTO> availableRewards,
        List<LoyaltyTransactionDTO> transactions
) {
}

