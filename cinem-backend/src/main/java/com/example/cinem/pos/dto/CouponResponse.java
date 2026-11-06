package com.example.cinem.pos.dto;

import java.time.Instant;

public record CouponResponse(
        Long id,
        String code,
        String description,
        String discountType,
        Integer discountValue,
        Integer minOrderAmount,
        Integer maxDiscountAmount,
        Boolean isActive,
        Instant expiresAt,
        Long userId
) {}

