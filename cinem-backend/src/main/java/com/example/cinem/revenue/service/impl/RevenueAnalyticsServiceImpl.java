package com.example.cinem.revenue.service.impl;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.revenue.dto.DashboardDTO;
import com.example.cinem.revenue.service.AnalyticsRows;
import com.example.cinem.revenue.service.RevenueAnalyticsQueries;
import com.example.cinem.revenue.service.RevenueAnalyticsService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RevenueAnalyticsServiceImpl implements RevenueAnalyticsService {

    /** Must match the SQL grouping zone ('Asia/Ho_Chi_Minh') in RevenueAnalyticsQueries. */
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int MAX_RANGE_DAYS = 92;
    private static final int TOP_MOVIES_LIMIT = 5;
    private static final int RATIO_SCALE = 4;

    private final RevenueAnalyticsQueries queries;

    /** Not constructor-injected; tests replace it to control "now". */
    private Clock clock = Clock.systemUTC();

    @Override
    @Transactional(readOnly = true)
    public DashboardDTO getDashboard(LocalDate from, LocalDate to) {
        Instant now = Instant.now(clock);
        LocalDate end = to != null ? to : now.atZone(VIETNAM_ZONE).toLocalDate();
        LocalDate start = from != null ? from : end.minusDays(6);
        if (start.isAfter(end)) {
            throw new BadRequestException("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
        }
        if (ChronoUnit.DAYS.between(start, end) >= MAX_RANGE_DAYS) {
            throw new BadRequestException("Khoảng thời gian tối đa là " + MAX_RANGE_DAYS + " ngày.");
        }

        Instant fromInclusive = start.atStartOfDay(VIETNAM_ZONE).toInstant();
        Instant toExclusive = end.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();

        List<DashboardDTO.DailyRevenue> revenueByDay = zeroFilledDays(start, end,
                queries.dailyRevenue(fromInclusive, toExclusive));
        long ticketRevenue = revenueByDay.stream().mapToLong(DashboardDTO.DailyRevenue::ticketRevenue).sum();
        long fnbRevenue = revenueByDay.stream().mapToLong(DashboardDTO.DailyRevenue::fnbRevenue).sum();

        DashboardDTO.Kpis kpis = new DashboardDTO.Kpis(
                ticketRevenue + fnbRevenue,
                ticketRevenue,
                fnbRevenue,
                queries.ticketsSold(fromInclusive, toExclusive),
                queries.fnbOrderCount(fromInclusive, toExclusive),
                occupancyRate(fromInclusive, toExclusive, now));

        List<DashboardDTO.TopMovie> topMovies = queries.topMovies(fromInclusive, toExclusive, TOP_MOVIES_LIMIT)
                .stream()
                .map(m -> new DashboardDTO.TopMovie(
                        m.movieId(), m.title(), m.posterUrl(), m.ticketsSold(), m.ticketRevenue()))
                .toList();

        return new DashboardDTO(
                new DashboardDTO.Range(start, end),
                kpis,
                revenueByDay,
                topMovies,
                genreShare(queries.genreTickets(fromInclusive, toExclusive)));
    }

    private static List<DashboardDTO.DailyRevenue> zeroFilledDays(
            LocalDate start, LocalDate end, List<AnalyticsRows.DailyRevenue> rows) {
        Map<LocalDate, AnalyticsRows.DailyRevenue> byDay = new HashMap<>();
        for (AnalyticsRows.DailyRevenue row : rows) {
            byDay.put(row.day(), row);
        }
        return start.datesUntil(end.plusDays(1))
                .map(day -> {
                    AnalyticsRows.DailyRevenue row = byDay.get(day);
                    return row == null
                            ? new DashboardDTO.DailyRevenue(day, 0, 0)
                            : new DashboardDTO.DailyRevenue(day, row.ticketRevenue(), row.fnbRevenue());
                })
                .toList();
    }

    /** Only showtimes that have already started count, so the window is capped at now. */
    private double occupancyRate(Instant fromInclusive, Instant toExclusive, Instant now) {
        Instant cappedEnd = toExclusive.isBefore(now) ? toExclusive : now;
        if (!cappedEnd.isAfter(fromInclusive)) {
            return 0.0;
        }
        AnalyticsRows.Occupancy occupancy = queries.occupancy(fromInclusive, cappedEnd);
        if (occupancy.capacity() <= 0) {
            return 0.0;
        }
        return Math.min(1.0, ratio(occupancy.seatsSold(), occupancy.capacity()));
    }

    private static List<DashboardDTO.GenreShare> genreShare(List<AnalyticsRows.GenreTickets> rows) {
        long total = rows.stream().mapToLong(AnalyticsRows.GenreTickets::ticketsSold).sum();
        if (total <= 0) {
            return List.of();
        }
        return rows.stream()
                .sorted(Comparator.comparingLong(AnalyticsRows.GenreTickets::ticketsSold).reversed()
                        .thenComparingLong(AnalyticsRows.GenreTickets::genreId))
                .map(g -> new DashboardDTO.GenreShare(g.genreId(), g.name(), g.ticketsSold(),
                        ratio(g.ticketsSold(), total)))
                .toList();
    }

    private static double ratio(long numerator, long denominator) {
        return BigDecimal.valueOf(numerator)
                .divide(BigDecimal.valueOf(denominator), RATIO_SCALE, RoundingMode.HALF_UP)
                .doubleValue();
    }
}
