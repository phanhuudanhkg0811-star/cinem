package com.example.cinem.ticketing.dto;

import java.time.Instant;
import java.util.List;

public record SeatLockResponse(
        Long showtimeId,
        String clientToken,
        List<Long> lockedSeatIds,
        Instant expiresAt,
        long remainingSeconds
) {}

