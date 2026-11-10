package com.example.cinem.pos.dto;

public record ApplyCouponResponse(
        String code,
        String description,
        Integer discountAmount,
        Integer finalAmount,
        boolean isValid
) {}

