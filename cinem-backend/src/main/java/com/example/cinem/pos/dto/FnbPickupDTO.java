package com.example.cinem.pos.dto;

import java.time.Instant;
import java.util.List;

/**
 * F&B order as seen by staff at the handover station (UC16). {@code source} is BOOKING for
 * combos bought with tickets and STANDALONE for direct F&B checkout. Booking-only fields
 * (orderCode, ticketCodes, movieTitle, roomName, showtimeStart) are null/empty for standalone.
 */
public record FnbPickupDTO(
        Long fnbOrderId,
        String receiptCode,
        String source,
        String orderCode,
        List<String> ticketCodes,
        String movieTitle,
        String roomName,
        Instant showtimeStart,
        String customerName,
        String customerPhone,
        List<Item> items,
        Integer totalAmount,
        String paymentMethod,
        String fulfillmentStatus,
        Instant createdAt,
        Instant fulfilledAt,
        String fulfilledByName
) {
    public record Item(String itemName, Integer quantity, Integer subtotalPrice) {}
}
