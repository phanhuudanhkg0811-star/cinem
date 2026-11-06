package com.example.cinem.revenue.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.cinem.revenue.entity.AdjustmentType;
import com.example.cinem.revenue.entity.CustomerType;
import com.example.cinem.revenue.entity.PricingRule;
import com.example.cinem.revenue.entity.PricingRuleType;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class PriceCalculatorTest {

    private static final LocalDate SATURDAY = LocalDate.of(2026, 11, 7);
    private static final LocalDate MONDAY = LocalDate.of(2026, 11, 2);
    private static final Set<String> ALL_DAYS = Set.of("1", "2", "3", "4", "5", "6", "7");

    private static PricingRule.PricingRuleBuilder base(long id, PricingRuleType type, AdjustmentType adj, int value) {
        return PricingRule.builder()
                .id(id)
                .ruleName("r" + id)
                .ruleType(type)
                .adjustmentType(adj)
                .adjustmentValue(value)
                .priority(1)
                .active(true);
    }

    private static PricingRule slot(long id, AdjustmentType adj, int value, int priority) {
        return base(id, PricingRuleType.TIME_SLOT, adj, value)
                .startTime(LocalTime.of(18, 0))
                .endTime(LocalTime.of(22, 0))
                .priority(priority)
                .build();
    }

    private static PricingRule weekend(long id, AdjustmentType adj, int value) {
        return base(id, PricingRuleType.DAY_OF_WEEK, adj, value)
                .daysOfWeek(Set.of("6", "7"))
                .build();
    }

    private static PriceInput input(LocalDate date, LocalTime time, CustomerType ct) {
        return new PriceInput("ROOM_2D", "VIP", 90000, date, time, ct);
    }

    private static int price(List<PricingRule> rules, LocalDate date, LocalTime time, CustomerType ct) {
        return PriceCalculator.calculate(input(date, time, ct), 20000, rules).finalPrice();
    }

    @Test
    void noRules_returnsBasePlusSeatDelta() {
        assertThat(price(List.of(), MONDAY, LocalTime.of(10, 0), null)).isEqualTo(110000);
    }

    @Test
    void fixedSlotAndWeekend_stack() {
        var rules = List.of(slot(1, AdjustmentType.FIXED, 10000, 1), weekend(2, AdjustmentType.FIXED, 15000));
        assertThat(price(rules, SATURDAY, LocalTime.of(19, 0), null)).isEqualTo(135000);
    }

    @Test
    void percentUsesSubtotalWithoutCompounding() {
        var rules = List.of(slot(1, AdjustmentType.PERCENT, 10, 1), weekend(2, AdjustmentType.PERCENT, 10));
        assertThat(price(rules, SATURDAY, LocalTime.of(19, 0), null)).isEqualTo(132000);
    }

    @Test
    void slotStartInclusive_endExclusive() {
        var rules = List.of(slot(1, AdjustmentType.FIXED, 10000, 1));
        assertThat(price(rules, MONDAY, LocalTime.of(18, 0), null)).isEqualTo(120000);
        assertThat(price(rules, MONDAY, LocalTime.of(22, 0), null)).isEqualTo(110000);
    }

    @Test
    void effectiveDatesInclusive_nullToIsOpenEnded() {
        LocalDate from = LocalDate.of(2026, 11, 1);
        LocalDate to = LocalDate.of(2026, 11, 10);
        LocalTime t = LocalTime.of(10, 0);
        var bounded = List.of(base(1, PricingRuleType.DAY_OF_WEEK, AdjustmentType.FIXED, 10000)
                .daysOfWeek(ALL_DAYS)
                .effectiveFrom(from)
                .effectiveTo(to)
                .build());
        assertThat(price(bounded, from, t, null)).isEqualTo(120000);
        assertThat(price(bounded, to, t, null)).isEqualTo(120000);
        assertThat(price(bounded, to.plusDays(1), t, null)).isEqualTo(110000);
        var open = List.of(base(1, PricingRuleType.DAY_OF_WEEK, AdjustmentType.FIXED, 10000)
                .daysOfWeek(ALL_DAYS)
                .effectiveFrom(from)
                .build());
        assertThat(price(open, to.plusDays(100), t, null)).isEqualTo(120000);
    }

    @Test
    void sameTypeOverlap_onlyHighestPriorityApplies() {
        var rules = List.of(slot(1, AdjustmentType.FIXED, 10000, 1), slot(2, AdjustmentType.FIXED, 20000, 2));
        assertThat(price(rules, MONDAY, LocalTime.of(19, 0), null)).isEqualTo(130000);
    }

    @Test
    void samePriority_lowestIdWins() {
        var rules = List.of(slot(2, AdjustmentType.FIXED, 20000, 1), slot(1, AdjustmentType.FIXED, 10000, 1));
        assertThat(price(rules, MONDAY, LocalTime.of(19, 0), null)).isEqualTo(120000);
    }

    @Test
    void customerDiscountNeedsMatchingType() {
        var rules = List.of(base(1, PricingRuleType.CUSTOMER_TYPE, AdjustmentType.PERCENT, 20)
                .customerType(CustomerType.STUDENT)
                .build());
        assertThat(price(rules, MONDAY, LocalTime.of(10, 0), CustomerType.STUDENT)).isEqualTo(88000);
        assertThat(price(rules, MONDAY, LocalTime.of(10, 0), null)).isEqualTo(110000);
    }

    @Test
    void roundsToNearestThousandHalfUp() {
        LocalTime t = LocalTime.of(10, 0);
        var up = new PriceInput("ROOM_2D", "VIP", 75500, MONDAY, t, null);
        var down = new PriceInput("ROOM_2D", "VIP", 75499, MONDAY, t, null);
        assertThat(PriceCalculator.calculate(up, 20000, List.of()).finalPrice()).isEqualTo(96000);
        assertThat(PriceCalculator.calculate(down, 20000, List.of()).finalPrice()).isEqualTo(95000);
    }

    @Test
    void belowZero_keepsRawAndFloorsFinal() {
        var rules = List.of(base(1, PricingRuleType.CUSTOMER_TYPE, AdjustmentType.FIXED, 200000)
                .customerType(CustomerType.MEMBER)
                .build());
        var quote = PriceCalculator.calculate(input(MONDAY, LocalTime.of(10, 0), CustomerType.MEMBER), 20000, rules);
        assertThat(quote.finalPrice()).isEqualTo(0);
        assertThat(quote.rawPrice()).isEqualTo(-90000);
    }

    @Test
    void emptyRoomAndSeatSets_applyToAll() {
        var rules = List.of(slot(1, AdjustmentType.FIXED, 10000, 1));
        var in = new PriceInput("ROOM_IMAX", "SWEETBOX", 90000, MONDAY, LocalTime.of(19, 0), null);
        assertThat(PriceCalculator.calculate(in, 20000, rules).finalPrice()).isEqualTo(120000);
    }

    @Test
    void seatTypeFilter_excludesOthers() {
        var rules = List.of(base(1, PricingRuleType.TIME_SLOT, AdjustmentType.FIXED, 10000)
                .startTime(LocalTime.of(18, 0))
                .endTime(LocalTime.of(22, 0))
                .seatTypes(Set.of("VIP"))
                .build());
        var in = new PriceInput("ROOM_2D", "STANDARD", 90000, MONDAY, LocalTime.of(19, 0), null);
        assertThat(PriceCalculator.calculate(in, 0, rules).finalPrice()).isEqualTo(90000);
    }

    @Test
    void blockedSeat_zeroDelta_doesNotThrow() {
        var in = new PriceInput("ROOM_2D", "BLOCKED", 90000, MONDAY, LocalTime.of(10, 0), null);
        assertThat(PriceCalculator.calculate(in, 0, List.of()).finalPrice()).isEqualTo(90000);
    }

    @Test
    void snapshot_listsEveryLine() {
        var rules = List.of(base(3, PricingRuleType.TIME_SLOT, AdjustmentType.FIXED, 10000)
                .startTime(LocalTime.of(18, 0))
                .endTime(LocalTime.of(22, 0))
                .build());
        var quote = PriceCalculator.calculate(input(MONDAY, LocalTime.of(19, 0), null), 20000, rules);
        assertThat(quote.snapshot()).isEqualTo("BASE=90000|SEAT=20000|RULE#3=10000|FINAL=120000");
    }

    @Test
    void linesSumToFinal() {
        var in = new PriceInput("ROOM_2D", "VIP", 75500, MONDAY, LocalTime.of(10, 0), null);
        var quote = PriceCalculator.calculate(in, 20000, List.of());
        assertThat(quote.lines().stream().mapToInt(PriceLine::amount).sum()).isEqualTo(quote.finalPrice());
        assertThat(quote.lines()).anyMatch(l -> l.kind().equals("ROUNDING"));
    }
}
