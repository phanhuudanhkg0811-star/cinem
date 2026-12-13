package com.example.cinem.revenue.service.optimization;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.common.exception.ConflictException;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ShowtimeDailyCapPolicyTest {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final LocalDate DAY = LocalDate.of(2027, 1, 4);

    private final ShowtimeDailyCapPolicy policy = new ShowtimeDailyCapPolicy();

    @Test
    void existingShowtimeCountsTowardTheFinalDailyCap() {
        assertThatThrownBy(() -> policy.validate(
                List.of(existing(1L, 10L, "SCHEDULED", 10)),
                List.of(request(10L, 14), request(20L, 18))))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("phim 10 có 2/3 suất")
                .hasMessageContaining("tối đa 1 suất/ngày");
    }

    @Test
    void cancelledShowtimesDoNotCountTowardTheCap() {
        policy.validate(
                List.of(existing(1L, 10L, "CANCELLED", 10)),
                List.of(request(10L, 14), request(20L, 18)));
    }

    @Test
    void existingOverCapIsGrandfatheredWhenBatchAddsAnotherMovie() {
        policy.validate(
                List.of(
                        existing(1L, 10L, "SCHEDULED", 10),
                        existing(2L, 10L, "SCHEDULED", 14),
                        existing(3L, 10L, "SCHEDULED", 18)),
                List.of(request(20L, 21)));
    }

    @Test
    void oneMovieDayUsesTheFinalStateCap() {
        assertThatThrownBy(() -> policy.validate(
                List.of(),
                List.of(request(10L, 10), request(10L, 14))))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("phim 10 có 2/2 suất")
                .hasMessageContaining("tối đa 1 suất/ngày");
    }

    @Test
    void oneMovieDayWithOneShowtimeFitsTheMinimumCap() {
        policy.validate(
                List.of(),
                List.of(request(10L, 10)));
    }

    private static CreateShowtimeRequest request(long movieId, int hour) {
        return new CreateShowtimeRequest(
                movieId,
                1L,
                DAY,
                LocalTime.of(hour, 0),
                90000);
    }

    private static Showtime existing(long id, long movieId, String status, int hour) {
        Instant start = DAY.atTime(hour, 0).atZone(VIETNAM_ZONE).toInstant();
        return Showtime.builder()
                .id(id)
                .movie(Movie.builder().id(movieId).build())
                .startTime(start)
                .endTime(start.plusSeconds(7_200))
                .status(status)
                .build();
    }
}
