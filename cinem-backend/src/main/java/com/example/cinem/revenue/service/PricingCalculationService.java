package com.example.cinem.revenue.service;

import com.example.cinem.revenue.entity.CustomerType;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.Map;

public interface PricingCalculationService {

    /** Quotes every requested seat type; keys are upper-case seat types. customerType may be null. */
    Map<String, PriceQuote> quoteSeatTypes(
            String roomType, int basePrice, Instant startTime, Collection<String> seatTypes, CustomerType customerType);

    /** Estimate using the matrix STANDARD price as the base price. */
    PriceQuote estimate(String roomType, String seatType, LocalDate date, LocalTime time, CustomerType customerType);
}
