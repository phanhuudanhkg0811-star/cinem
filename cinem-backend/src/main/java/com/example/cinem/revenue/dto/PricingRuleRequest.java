package com.example.cinem.revenue.dto;

import com.example.cinem.revenue.entity.AdjustmentType;
import com.example.cinem.revenue.entity.CustomerType;
import com.example.cinem.revenue.entity.PricingRuleType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;

public record PricingRuleRequest(
        @NotBlank @Size(max = 100) String ruleName,
        @NotNull PricingRuleType ruleType,
        @NotNull AdjustmentType adjustmentType,
        @NotNull @Min(0) Integer adjustmentValue,
        LocalTime startTime,
        LocalTime endTime,
        Set<Integer> daysOfWeek,
        @Size(max = 45, message = "Tối đa 45 ngày lễ cho mỗi quy tắc") Set<LocalDate> holidayDates,
        CustomerType customerType,
        Set<String> roomTypes,
        Set<String> seatTypes,
        @NotNull LocalDate effectiveFrom,
        LocalDate effectiveTo,
        @NotNull @Min(0) Integer priority) {}
