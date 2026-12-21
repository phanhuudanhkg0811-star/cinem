package com.example.cinem.revenue.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record ProposeScheduleRequest(
        @NotNull(message = "weekStart là bắt buộc.")
        LocalDate weekStart
) {
}
