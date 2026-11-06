package com.example.cinem.revenue.dto;

import com.example.cinem.revenue.entity.AdjustmentType;
import com.example.cinem.revenue.entity.CustomerType;
import com.example.cinem.revenue.entity.PricingRuleType;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;

public record PricingRuleDTO(
        Long id,
        String ruleName,
        PricingRuleType ruleType,
        AdjustmentType adjustmentType,
        int adjustmentValue,
        LocalTime startTime,
        LocalTime endTime,
        Set<Integer> daysOfWeek,
        Set<LocalDate> holidayDates,
        CustomerType customerType,
        Set<String> roomTypes,
        Set<String> seatTypes,
        LocalDate effectiveFrom,
        LocalDate effectiveTo,
        int priority,
        boolean active,
        Long createdBy,
        Long updatedBy,
        Instant createdAt,
        Instant updatedAt) {}
