package com.example.cinem.revenue.dto;

import com.example.cinem.revenue.entity.CustomerType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalTime;

public record PriceEstimateRequest(
        @NotBlank String roomType,
        @NotBlank String seatType,
        @NotNull LocalDate date,
        @NotNull LocalTime time,
        CustomerType customerType) {}
