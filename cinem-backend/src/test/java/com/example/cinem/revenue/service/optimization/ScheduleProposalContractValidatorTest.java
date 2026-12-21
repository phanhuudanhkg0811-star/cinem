package com.example.cinem.revenue.service.optimization;

import com.example.cinem.revenue.dto.ScheduleOptimizationItemDTO;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ScheduleProposalContractValidatorTest {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final LocalDate WEEK_START = LocalDate.now(VIETNAM_ZONE)
            .with(java.time.temporal.TemporalAdjusters.nextOrSame(java.time.DayOfWeek.MONDAY))
            .plusWeeks(1);

    private final ScheduleProposalContractValidator validator = new ScheduleProposalContractValidator();

    @Test
    void rejectsAnItemWhoseStartAtBelongsToTheFollowingDate() {
        ScheduleOptimizationItemDTO item = item(
                WEEK_START,
                LocalTime.of(22, 0),
                WEEK_START.plusDays(1).atTime(0, 30).atZone(VIETNAM_ZONE).toInstant(),
                WEEK_START.plusDays(1).atTime(0, 30).atZone(VIETNAM_ZONE).toInstant());

        assertThatThrownBy(() -> validator.validate(WEEK_START, List.of(item)))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void rejectsAnItemThatRunsPastUc14ClosingAfterBuffer() {
        Instant start = WEEK_START.atTime(22, 0).atZone(VIETNAM_ZONE).toInstant();
        Instant end = WEEK_START.plusDays(1).atTime(0, 50).atZone(VIETNAM_ZONE).toInstant();
        ScheduleOptimizationItemDTO item = item(WEEK_START, LocalTime.of(22, 0), start, end);

        assertThatThrownBy(() -> validator.validate(WEEK_START, List.of(item)))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void rejectsAnItemOutsideTheSevenDayTargetWindow() {
        LocalDate outside = WEEK_START.plusDays(7);
        Instant start = outside.atTime(10, 0).atZone(VIETNAM_ZONE).toInstant();
        ScheduleOptimizationItemDTO item = item(outside, LocalTime.of(10, 0), start, start.plusSeconds(7200));

        assertThatThrownBy(() -> validator.validate(WEEK_START, List.of(item)))
                .isInstanceOf(IllegalStateException.class);
    }

    private static ScheduleOptimizationItemDTO item(
            LocalDate date,
            LocalTime startTime,
            Instant startAt,
            Instant endAt) {
        return new ScheduleOptimizationItemDTO(
                null,
                10L,
                "Test movie",
                1L,
                "Room 1",
                "2D",
                date,
                startTime,
                startAt,
                endAt,
                90000,
                0.5,
                100,
                List.of(),
                false);
    }
}
