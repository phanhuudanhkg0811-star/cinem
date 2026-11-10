package com.example.cinem.engagement.dto;

import java.time.Instant;

public record LoyaltyTransactionDTO(
        Long txnId,
        Integer pointDelta,
        String reason,
        Long bookingOrderId,
        Instant transactionTime
) {
}

