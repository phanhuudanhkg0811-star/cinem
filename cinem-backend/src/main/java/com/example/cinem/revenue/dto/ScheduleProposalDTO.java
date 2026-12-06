package com.example.cinem.revenue.dto;

import java.time.LocalDate;
import java.util.List;

public record ScheduleProposalDTO(
        LocalDate weekStart,
        String modelVersion,
        List<ScheduleOptimizationItemDTO> items,
        long totalExpectedRevenue,
        long baselineExpectedRevenue,
        double upliftPercent,
        List<String> warnings,
        String explanation
) {
}
