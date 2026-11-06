package com.example.cinem.engagement.dto;

import jakarta.validation.constraints.NotBlank;

public record RedeemRewardRequestDTO(
        @NotBlank(message = "Mã phần thưởng (rewardId) không được để trống")
        String rewardId
) {
}

