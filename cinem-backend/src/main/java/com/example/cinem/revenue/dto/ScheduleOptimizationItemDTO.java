package com.example.cinem.revenue.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record ScheduleOptimizationItemDTO(
        Long showtimeId,
        Long movieId,
        String movieTitle,
        Long roomId,
        String roomName,
        String format,
        LocalDate date,
        LocalTime startTime,
        Instant startAt,
        Instant endAt,
        Integer basePrice,
        double predictedOccupancy,
        long expectedRevenue,
        List<TopFactorDTO> topFactors,
        boolean locked
) {
}
