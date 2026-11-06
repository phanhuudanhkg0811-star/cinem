package com.example.cinem.revenue.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.revenue.entity.AdjustmentType;
import com.example.cinem.revenue.entity.BasePriceEntry;
import com.example.cinem.revenue.entity.CustomerType;
import com.example.cinem.revenue.entity.PricingRule;
import com.example.cinem.revenue.entity.PricingRuleType;
import com.example.cinem.revenue.repository.BasePriceEntryRepository;
import com.example.cinem.revenue.repository.PricingRuleRepository;
import com.example.cinem.revenue.service.impl.PricingCalculationServiceImpl;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class PricingCalculationServiceTest {

    private PricingRuleRepository ruleRepository;
    private BasePriceEntryRepository matrixRepository;
    private PricingCalculationServiceImpl service;
    private List<PricingRule> rules;

    @BeforeEach
    void setUp() {
        ruleRepository = mock(PricingRuleRepository.class);
        matrixRepository = mock(BasePriceEntryRepository.class);
        rules = List.of();
        when(ruleRepository.findByActiveTrue()).thenAnswer(i -> rules);
        when(matrixRepository.findByRoomType(anyString()))
                .thenReturn(List.of(entry("STANDARD", 90000), entry("VIP", 110000)));
        service = new PricingCalculationServiceImpl(ruleRepository, matrixRepository);
    }

    private static BasePriceEntry entry(String seatType, int amount) {
        return BasePriceEntry.builder().roomType("ROOM_2D").seatType(seatType).amount(amount).build();
    }

    private static PricingRule.PricingRuleBuilder rule(PricingRuleType type, AdjustmentType adj, int value) {
        return PricingRule.builder()
                .id(1L)
                .ruleName("r")
                .ruleType(type)
                .adjustmentType(adj)
                .adjustmentValue(value)
                .priority(1)
                .active(true);
    }

    private static final Instant SHOWTIME = Instant.parse("2026-11-06T10:00:00Z");

    @Test
    void quoteSeatTypes_usesVietnamDate() {
        rules = List.of(rule(PricingRuleType.DAY_OF_WEEK, AdjustmentType.FIXED, 15000)
                .daysOfWeek(Set.of("6"))
                .build());
        Instant start = Instant.parse("2026-11-06T17:30:00Z");

        Map<String, PriceQuote> result = service.quoteSeatTypes("ROOM_2D", 90000, start, List.of("STANDARD"), null);

        assertThat(result.get("STANDARD").finalPrice()).isEqualTo(105000);
    }

    @Test
    void quoteSeatTypes_addsSeatDeltaToShowtimePrice() {
        Map<String, PriceQuote> result = service.quoteSeatTypes("ROOM_2D", 100000, SHOWTIME, List.of("VIP"), null);

        assertThat(result.get("VIP").finalPrice()).isEqualTo(120000);
    }

    @Test
    void quoteSeatTypes_queriesOnceForManySeatTypes() {
        Map<String, PriceQuote> result =
                service.quoteSeatTypes("ROOM_2D", 90000, SHOWTIME, List.of("STANDARD", "VIP", "SWEETBOX"), null);

        assertThat(result).containsOnlyKeys("STANDARD", "VIP", "SWEETBOX");
        verify(ruleRepository, times(1)).findByActiveTrue();
        verify(matrixRepository, times(1)).findByRoomType("ROOM_2D");
    }

    @Test
    void quoteSeatTypes_missingMatrixRow_treatedAsZero() {
        Map<String, PriceQuote> result = service.quoteSeatTypes("ROOM_2D", 90000, SHOWTIME, List.of("BLOCKED"), null);

        assertThat(result.get("BLOCKED").finalPrice()).isEqualTo(90000);
    }

    private PricingRule studentRule() {
        return rule(PricingRuleType.CUSTOMER_TYPE, AdjustmentType.PERCENT, 10)
                .customerType(CustomerType.STUDENT)
                .build();
    }

    @Test
    void quoteSeatTypes_nullCustomer_skipsCustomerRules() {
        rules = List.of(studentRule());

        Map<String, PriceQuote> result = service.quoteSeatTypes("ROOM_2D", 90000, SHOWTIME, List.of("STANDARD"), null);

        assertThat(result.get("STANDARD").finalPrice()).isEqualTo(90000);
    }

    @Test
    void quoteSeatTypes_customerType_appliesDiscount() {
        rules = List.of(studentRule());

        Map<String, PriceQuote> result =
                service.quoteSeatTypes("ROOM_2D", 90000, SHOWTIME, List.of("STANDARD"), CustomerType.STUDENT);

        assertThat(result.get("STANDARD").finalPrice()).isEqualTo(81000);
    }

    @Test
    void estimate_usesStandardPriceAsBase() {
        PriceQuote quote = service.estimate(
                "ROOM_2D", "VIP", LocalDate.of(2026, 11, 2), LocalTime.of(10, 0), null);

        assertThat(quote.finalPrice()).isEqualTo(110000);
    }

    @Test
    void estimate_unknownRoomType_rejected() {
        assertThatThrownBy(() -> service.estimate(
                        "ROOM_9D", "VIP", LocalDate.of(2026, 11, 2), LocalTime.of(10, 0), null))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void estimate_unknownOrBlockedSeatType_rejected() {
        for (String seat : List.of("BLOCKED", "FOO")) {
            assertThatThrownBy(() -> service.estimate(
                            "ROOM_2D", seat, LocalDate.of(2026, 11, 2), LocalTime.of(10, 0), null))
                    .as(seat)
                    .isInstanceOf(BadRequestException.class);
        }
    }

    @Test
    void estimate_queriesEachRepositoryOnce() {
        service.estimate("ROOM_2D", "VIP", LocalDate.of(2026, 11, 2), LocalTime.of(10, 0), null);

        verify(ruleRepository, times(1)).findByActiveTrue();
        verify(matrixRepository, times(1)).findByRoomType("ROOM_2D");
    }
}
