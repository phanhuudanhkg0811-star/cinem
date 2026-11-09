package com.example.cinem.ticketing.dto;

import java.time.Instant;
import java.util.List;

public record AutoAllocateSeatsResponse(
        Long showtimeId,
        int groupSize,
        String rowLabel,
        List<SeatDTO> allocatedSeats,
        int totalPrice,
        boolean isLocked,
        Instant lockExpiresAt,
        Long remainingSeconds,
        String message
) {}
