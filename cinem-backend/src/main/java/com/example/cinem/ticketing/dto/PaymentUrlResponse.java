package com.example.cinem.ticketing.dto;

import java.time.Instant;

public record PaymentUrlResponse(
        String orderCode,
        String paymentUrl,
        String paymentMethod,
        Integer amount,
        Instant expiresAt
) {}
