package com.example.cinem.revenue.event;

/** Published after pricing rules or the base price matrix change (e.g. so CinemBot re-indexes prices). */
public record PricingChangedEvent(String table) {
}
