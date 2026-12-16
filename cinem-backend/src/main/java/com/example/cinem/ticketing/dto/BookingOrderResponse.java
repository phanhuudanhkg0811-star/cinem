package com.example.cinem.ticketing.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record BookingOrderResponse(
        Long orderId,
        String orderCode,
        Long showtimeId,
        String movieTitle,
        String moviePoster,
        String roomName,
        String roomType,
        String startTime,
        Integer seatSubtotal,
        Integer fnbSubtotal,
        Integer discountAmount,
        Integer totalAmount,
        String status,
        String customerName,
        String customerEmail,
        String customerPhone,
        String paymentMethod,
        List<TicketDetailDTO> tickets,
        List<BookingFnbLineDTO> fnbItems,
        Instant createdAt
) {
    public record TicketDetailDTO(
            UUID ticketUuid,
            String ticketCode,
            Long seatId,
            String seatCode,
            String seatType,
            Integer unitPrice,
            String qrPayload,
            String status
    ) {}

    public record BookingFnbLineDTO(
            Long itemId,
            String itemName,
            Integer quantity,
            Integer unitPrice,
            Integer subtotal
    ) {}
}

