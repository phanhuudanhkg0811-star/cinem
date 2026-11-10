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
        String status,
        Integer totalSeats,
        Integer availableSeats
) {
    public ShowtimeDTO(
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
        this(id, movieId, roomId, roomName, format, startTime, endTime, basePrice, status, null, null);
    }
}
