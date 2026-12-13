package com.example.cinem.revenue.service.optimization;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.common.exception.ConflictException;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;

/**
 * Applies the UC17 daily movie-share rule to the final state of an Apply batch.
 * The cap is evaluated against the final non-cancelled state after the batch.
 * Existing over-cap showtimes are grandfathered; a batch cannot add more of that movie.
 */
@Component
public class ShowtimeDailyCapPolicy {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM");
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    public void validate(
            Collection<Showtime> existingShowtimes,
            Collection<CreateShowtimeRequest> requestedItems) {
        Map<LocalDate, Map<Long, Integer>> existingCounts = new HashMap<>();
        Map<LocalDate, Map<Long, Integer>> requestedCounts = new HashMap<>();

        for (Showtime showtime : existingShowtimes) {
            if (showtime == null
                    || "CANCELLED".equalsIgnoreCase(showtime.getStatus())
                    || showtime.getStartTime() == null
                    || showtime.getMovie() == null
                    || showtime.getMovie().getId() == null) {
                continue;
            }
            LocalDate date = showtime.getStartTime()
                    .atZone(VIETNAM_ZONE)
                    .toLocalDate();
            increment(existingCounts, date, showtime.getMovie().getId());
        }

        for (CreateShowtimeRequest item : requestedItems) {
            if (item == null || item.date() == null || item.movieId() == null) {
                continue;
            }
            increment(requestedCounts, item.date(), item.movieId());
        }

        for (Map.Entry<LocalDate, Map<Long, Integer>> requestedDay : requestedCounts.entrySet()) {
            LocalDate date = requestedDay.getKey();
            Map<Long, Integer> finalCounts = new HashMap<>(
                    existingCounts.getOrDefault(date, Map.of()));
            requestedDay.getValue().forEach(
                    (movieId, count) -> finalCounts.merge(movieId, count, Integer::sum));

            int totalShowtimes = finalCounts.values().stream().mapToInt(Integer::intValue).sum();
            int cap = Math.max(1, totalShowtimes / 2);
            for (Map.Entry<Long, Integer> movieCount : finalCounts.entrySet()) {
                int requestedCount = requestedDay.getValue().getOrDefault(movieCount.getKey(), 0);
                if (requestedCount > 0 && movieCount.getValue() > cap) {
                    throw new ConflictException(
                            "Ngày " + DATE_FORMAT.format(date)
                                    + ": phim " + movieCount.getKey()
                                    + " có " + movieCount.getValue() + "/" + totalShowtimes
                                    + " suất, vượt giới hạn tối đa " + cap + " suất/ngày.");
                }
            }
        }
    }

    private static void increment(
            Map<LocalDate, Map<Long, Integer>> counts,
            LocalDate date,
            Long movieId) {
        counts.computeIfAbsent(date, ignored -> new HashMap<>())
                .merge(movieId, 1, Integer::sum);
    }
}
