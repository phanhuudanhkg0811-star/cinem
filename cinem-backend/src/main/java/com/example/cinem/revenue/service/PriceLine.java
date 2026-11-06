package com.example.cinem.revenue.service;

/** kind is one of BASE, SEAT, SURCHARGE, DISCOUNT, ROUNDING. */
public record PriceLine(String kind, Long ruleId, String label, int amount) {}
