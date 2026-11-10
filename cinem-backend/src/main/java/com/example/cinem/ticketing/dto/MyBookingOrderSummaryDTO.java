package com.example.cinem.ticketing.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record MyBookingOrderSummaryDTO(
        Long orderId,
        String orderCode,
        String status,
        Integer totalAmount,
        Instant createdAt,
        MovieInfo movie,
        ShowtimeInfo showtime,
        List<TicketInfo> tickets,
        String fnbSummary,
        String viewingStatus
) {
    public record MovieInfo(
            Long id,
            String title,
            String posterUrl,
            String ageRating,
            int durationMinutes,
            String format
    ) {}

    public record ShowtimeInfo(
            Long id,
            String roomName,
            String roomType,
            Instant startTime,
            Instant endTime
    ) {}

    public record TicketInfo(
            UUID ticketUuid,
            String ticketCode,
            String seatCode,
            String seatType,
            Integer unitPrice,
            String status,
            String qrPayload
    ) {}
}
