package com.example.cinem.catalog.dto;

import java.time.Instant;

/** {@code blockedUntil} is {@code endTime} plus the 15 minute cleaning buffer. */
public record ScheduleItemDTO(
        Long id,
        Long movieId,
        String movieTitle,
        Long roomId,
        String roomName,
        String format,
        Instant startTime,
        Instant endTime,
        Instant blockedUntil,
        int basePrice,
        String status
) {
}
