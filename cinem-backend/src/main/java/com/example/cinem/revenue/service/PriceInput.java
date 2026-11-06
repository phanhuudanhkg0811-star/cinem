package com.example.cinem.revenue.service;

import com.example.cinem.revenue.entity.CustomerType;
import java.time.LocalDate;
import java.time.LocalTime;

public record PriceInput(
        String roomType,
        String seatType,
        int basePrice,
        LocalDate date,
        LocalTime time,
        CustomerType customerType) {}
