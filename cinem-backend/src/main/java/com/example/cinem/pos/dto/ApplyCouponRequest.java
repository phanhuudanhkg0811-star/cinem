package com.example.cinem.pos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ApplyCouponRequest(
        @NotBlank(message = "Mã giảm giá không được để trống")
        String code,
        @NotNull(message = "Tổng tiền tạm tính không được để trống")
        Integer orderAmount
) {}

