package com.example.cinem.catalog.dto;

import java.time.Instant;

public record ShowtimeDTO(
        Long id,
        Long movieId,
        Long roomId,
        String roomName,
        String format,
        Instant startTime,
        Instant endTime,
        int basePrice,
        String status
) {
}
