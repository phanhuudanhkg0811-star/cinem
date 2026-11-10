package com.example.cinem.revenue.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DeactivatePromotionRequest(
        @NotBlank(message = "Vui lòng nhập lý do tạm ngưng chiến dịch")
        @Size(max = 500, message = "Lý do tạm ngưng tối đa 500 ký tự")
        String reason
) {
}

