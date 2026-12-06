package com.example.cinem.revenue.dto;

public record HeatmapCellDTO(
        int dayOfWeek,
        String slot,
        double avgOccupancy,
        int samples
) {
}
