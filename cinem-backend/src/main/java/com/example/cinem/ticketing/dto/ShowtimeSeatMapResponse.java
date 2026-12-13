package com.example.cinem.ticketing.dto;

import java.time.Instant;
import java.util.List;

public record ShowtimeSeatMapResponse(
    Long showtimeId,
    Long movieId,
    String movieTitle,
    String moviePoster,
    String ageRating,
    int durationMinutes,
    Long roomId,
    String roomName,
    String roomType,
    int basePrice,
    Instant startTime,
    Instant endTime,
    int totalSeats,
    int availableSeats,
    int bookedSeats,
    Instant lockExpiresAt,
    List<SeatDTO> seats
) {}
