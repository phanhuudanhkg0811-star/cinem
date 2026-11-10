package com.example.cinem.ticketing.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record TicketDetailResponseDTO(
        UUID ticketUuid,
        String ticketCode,
        String status,
        String seatCode,
        String seatType,
        Integer unitPrice,
        String qrPayload,
        String hmacSignature,
        String orderCode,
        String customerName,
        String customerEmail,
        String customerPhone,
        MovieInfo movie,
        ShowtimeInfo showtime,
        List<FnbLineInfo> fnbLines,
        Instant checkedInAt,
        String gateId,
        Instant createdAt
) {
    public record MovieInfo(
            Long id,
            String title,
            String posterUrl,
            String backdropUrl,
            String ageRating,
            int durationMinutes,
            String format,
            String language,
            String subtitle
    ) {}

    public record ShowtimeInfo(
            Long id,
            String roomName,
            String roomType,
            Instant startTime,
            Instant endTime
    ) {}

    public record FnbLineInfo(
            String itemName,
            Integer quantity,
            Integer unitPrice
    ) {}
}
