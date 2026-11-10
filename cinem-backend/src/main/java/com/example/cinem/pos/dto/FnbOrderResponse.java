package com.example.cinem.pos.dto;

import java.time.Instant;
import java.util.List;

public record FnbOrderResponse(
        Long id,
        String posReceiptCode,
        String customerName,
        String customerPhone,
        String customerEmail,
        Integer subtotalAmount,
        Integer discountAmount,
        Integer totalAmount,
        String couponCode,
        String paymentMethod,
        String fulfillmentStatus,
        String paymentUrl,
        Instant createdAt,
        List<OrderLineDto> items
) {
    public record OrderLineDto(
            Long itemId,
            String itemName,
            Integer unitPrice,
            Integer quantity,
            Integer subtotalPrice
    ) {}
}

