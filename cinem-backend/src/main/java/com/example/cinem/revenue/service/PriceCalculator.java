package com.example.cinem.revenue.service;

import com.example.cinem.revenue.entity.AdjustmentType;
import com.example.cinem.revenue.entity.PricingRule;
import com.example.cinem.revenue.entity.PricingRuleType;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

public final class PriceCalculator {

    /** Highest priority first, ties broken by lowest id. */
    private static final Comparator<PricingRule> WINNER_ORDER = Comparator.comparingInt(PricingRule::getPriority)
            .reversed()
            .thenComparing(PricingRule::getId, Comparator.nullsLast(Comparator.naturalOrder()));

    private PriceCalculator() {}

    public static PriceQuote calculate(PriceInput input, int seatDelta, List<PricingRule> activeRules) {
        int subtotal = input.basePrice() + seatDelta;
        List<PriceLine> lines = new ArrayList<>();
        lines.add(new PriceLine("BASE", null, "Base price", input.basePrice()));
        lines.add(new PriceLine("SEAT", null, "Seat type", seatDelta));

        int raw = subtotal;
        for (PricingRuleType type : PricingRuleType.values()) {
            PricingRule rule = activeRules.stream()
                    .filter(r -> r.getRuleType() == type && matches(r, input))
                    .min(WINNER_ORDER)
                    .orElse(null);
            if (rule == null) {
                continue;
            }
            int amount = rule.getAdjustmentType() == AdjustmentType.FIXED
                    ? rule.getAdjustmentValue()
                    : subtotal * rule.getAdjustmentValue() / 100;
            if (type == PricingRuleType.CUSTOMER_TYPE) {
                lines.add(new PriceLine("DISCOUNT", rule.getId(), rule.getRuleName(), -amount));
                raw -= amount;
            } else {
                lines.add(new PriceLine("SURCHARGE", rule.getId(), rule.getRuleName(), amount));
                raw += amount;
            }
        }

        int rounded = Math.max(0, Math.floorDiv(raw + 500, 1000) * 1000);
        if (rounded != raw) {
            lines.add(new PriceLine("ROUNDING", null, "Rounding", rounded - raw));
        }
        return new PriceQuote(rounded, raw, List.copyOf(lines));
    }

    private static boolean matches(PricingRule r, PriceInput in) {
        if (!r.isActive()) {
            return false;
        }
        LocalDate date = in.date();
        if (r.getEffectiveFrom() != null && date.isBefore(r.getEffectiveFrom())) {
            return false;
        }
        if (r.getEffectiveTo() != null && date.isAfter(r.getEffectiveTo())) {
            return false;
        }
        if (!containsOrAll(r.getRoomTypes(), in.roomType()) || !containsOrAll(r.getSeatTypes(), in.seatType())) {
            return false;
        }
        return switch (r.getRuleType()) {
            case TIME_SLOT -> {
                LocalTime t = in.time();
                yield r.getStartTime() != null
                        && r.getEndTime() != null
                        && !t.isBefore(r.getStartTime())
                        && t.isBefore(r.getEndTime());
            }
            case DAY_OF_WEEK -> r.getDaysOfWeek() != null
                    && r.getDaysOfWeek().contains(String.valueOf(date.getDayOfWeek().getValue()));
            case HOLIDAY -> r.getHolidayDates() != null && r.getHolidayDates().contains(date.toString());
            case CUSTOMER_TYPE -> r.getCustomerType() != null && r.getCustomerType() == in.customerType();
        };
    }

    private static boolean containsOrAll(Set<String> set, String value) {
        return set == null || set.isEmpty() || set.contains(value);
    }
}
