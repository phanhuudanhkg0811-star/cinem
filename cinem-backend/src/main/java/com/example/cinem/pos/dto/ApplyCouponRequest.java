package com.example.cinem.pos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record ApplyCouponRequest(
        @NotBlank(message = "Mã giảm giá không được để trống")
        String code,
        @NotNull(message = "Tổng tiền tạm tính không được để trống")
        Integer orderAmount,
        @Pattern(regexp = "WEB_BOOKING|CONCESSION_POS", message = "Kênh giao dịch không hợp lệ")
        String channel
) {
    public ApplyCouponRequest(String code, Integer orderAmount) {
        this(code, orderAmount, null);
    }
}

