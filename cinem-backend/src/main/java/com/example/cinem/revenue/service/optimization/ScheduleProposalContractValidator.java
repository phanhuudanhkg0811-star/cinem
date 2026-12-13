package com.example.cinem.revenue.service.optimization;

import com.example.cinem.revenue.dto.ScheduleOptimizationItemDTO;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Validates the forecast response at the Java/UC14 boundary before it reaches the UI.
 * Locked items already exist in UC14; only unlocked items must pass create constraints.
 */
@Component
public class ScheduleProposalContractValidator {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final LocalTime OPENING = LocalTime.of(8, 0);
    private static final LocalTime CLOSING = LocalTime.of(1, 0);
    private static final Duration BUFFER = Duration.ofMinutes(15);
    private static final String INVALID_PROPOSAL =
            "Dịch vụ dự báo UC17 trả về suất chiếu không thể áp dụng qua UC14.";

    public void validate(LocalDate weekStart, List<ScheduleOptimizationItemDTO> items) {
        if (weekStart == null || items == null) {
            throw invalid();
        }
        LocalDate weekEnd = weekStart.plusDays(7);
        Instant now = Instant.now();

        for (ScheduleOptimizationItemDTO item : items) {
            if (item == null
                    || item.movieId() == null
                    || item.roomId() == null
                    || item.date() == null
                    || item.startTime() == null
                    || item.startAt() == null
                    || item.endAt() == null
                    || item.endAt().isBefore(item.startAt())
                    || item.date().isBefore(weekStart)
                    || !item.date().isBefore(weekEnd)) {
                throw invalid();
            }

            var localStart = item.startAt().atZone(VIETNAM_ZONE);
            if (!item.date().equals(localStart.toLocalDate())
                    || !item.startTime().equals(localStart.toLocalTime().truncatedTo(ChronoUnit.MINUTES))) {
                throw invalid();
            }

            if (item.locked()) {
                continue;
            }

            Instant closing = item.date().plusDays(1)
                    .atTime(CLOSING)
                    .atZone(VIETNAM_ZONE)
                    .toInstant();
            if (localStart.toLocalTime().isBefore(OPENING)
                    || !item.startAt().isAfter(now)
                    || item.endAt().plus(BUFFER).isAfter(closing)) {
                throw invalid();
            }
        }
    }

    private static IllegalStateException invalid() {
        return new IllegalStateException(INVALID_PROPOSAL);
    }
}
