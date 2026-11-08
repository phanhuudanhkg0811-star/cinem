package com.example.cinem.revenue.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.revenue.dto.DashboardDTO;
import com.example.cinem.revenue.service.impl.RevenueAnalyticsServiceImpl;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class RevenueAnalyticsServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-08T05:00:00Z");
    private static final Instant DEFAULT_FROM = Instant.parse("2026-11-01T17:00:00Z");
    private static final Instant DEFAULT_TO = Instant.parse("2026-11-08T17:00:00Z");

    @Mock
    private RevenueAnalyticsQueries queries;

    @InjectMocks
    private RevenueAnalyticsServiceImpl service;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(service, "clock", Clock.fixed(NOW, ZoneOffset.UTC));
        lenient().when(queries.dailyRevenue(any(), any())).thenReturn(List.of());
        lenient().when(queries.ticketsSold(any(), any())).thenReturn(0L);
        lenient().when(queries.fnbOrderCount(any(), any())).thenReturn(0L);
        lenient().when(queries.occupancy(any(), any())).thenReturn(new AnalyticsRows.Occupancy(0, 0));
        lenient().when(queries.topMovies(any(), any(), anyInt())).thenReturn(List.of());
        lenient().when(queries.genreTickets(any(), any())).thenReturn(List.of());
    }

    @Test
    void defaultsToLast7DaysEndingTodayVietnam() {
        DashboardDTO dto = service.getDashboard(null, null);

        assertThat(dto.range().from()).isEqualTo(LocalDate.of(2026, 11, 2));
        assertThat(dto.range().to()).isEqualTo(LocalDate.of(2026, 11, 8));
        verify(queries).dailyRevenue(DEFAULT_FROM, DEFAULT_TO);
        verify(queries).ticketsSold(DEFAULT_FROM, DEFAULT_TO);
        verify(queries).fnbOrderCount(DEFAULT_FROM, DEFAULT_TO);
        verify(queries).topMovies(DEFAULT_FROM, DEFAULT_TO, 5);
        verify(queries).genreTickets(DEFAULT_FROM, DEFAULT_TO);
    }

    @Test
    void defaultRangeUsesVietnamTodayAfterUtcMidnight() {
        ReflectionTestUtils.setField(service, "clock",
                Clock.fixed(Instant.parse("2026-11-08T20:00:00Z"), ZoneOffset.UTC));

        DashboardDTO dto = service.getDashboard(null, null);

        assertThat(dto.range().from()).isEqualTo(LocalDate.of(2026, 11, 3));
        assertThat(dto.range().to()).isEqualTo(LocalDate.of(2026, 11, 9));
        verify(queries).dailyRevenue(Instant.parse("2026-11-02T17:00:00Z"), Instant.parse("2026-11-09T17:00:00Z"));
    }

    @Test
    void defaultRangeStaysOnVietnamDayBeforeVnMidnight() {
        ReflectionTestUtils.setField(service, "clock",
                Clock.fixed(Instant.parse("2026-11-08T16:59:59Z"), ZoneOffset.UTC));
        assertThat(service.getDashboard(null, null).range().to()).isEqualTo(LocalDate.of(2026, 11, 8));

        ReflectionTestUtils.setField(service, "clock",
                Clock.fixed(Instant.parse("2026-11-08T17:00:00Z"), ZoneOffset.UTC));
        assertThat(service.getDashboard(null, null).range().to()).isEqualTo(LocalDate.of(2026, 11, 9));
    }

    @Test
    void occupancyIsClampedToOne() {
        when(queries.occupancy(DEFAULT_FROM, NOW)).thenReturn(new AnalyticsRows.Occupancy(210, 200));

        assertThat(service.getDashboard(null, null).kpis().occupancyRate()).isEqualTo(1.0);
    }

    @Test
    void occupancyIsCappedAtNow() {
        service.getDashboard(null, null);

        verify(queries).occupancy(DEFAULT_FROM, NOW);
    }

    @Test
    void occupancyIsSkippedWhenRangeIsEntirelyInTheFuture() {
        DashboardDTO dto = service.getDashboard(LocalDate.of(2026, 11, 9), LocalDate.of(2026, 11, 10));

        verify(queries, never()).occupancy(any(), any());
        assertThat(dto.kpis().occupancyRate()).isEqualTo(0.0);
    }

    @Test
    void zeroFillsMissingDays() {
        when(queries.dailyRevenue(DEFAULT_FROM, DEFAULT_TO)).thenReturn(List.of(
                new AnalyticsRows.DailyRevenue(LocalDate.of(2026, 11, 3), 100, 10),
                new AnalyticsRows.DailyRevenue(LocalDate.of(2026, 11, 6), 200, 20)));

        List<DashboardDTO.DailyRevenue> days = service.getDashboard(null, null).revenueByDay();

        assertThat(days).hasSize(7);
        assertThat(days).extracting(DashboardDTO.DailyRevenue::date).containsExactly(
                LocalDate.of(2026, 11, 2), LocalDate.of(2026, 11, 3), LocalDate.of(2026, 11, 4),
                LocalDate.of(2026, 11, 5), LocalDate.of(2026, 11, 6), LocalDate.of(2026, 11, 7),
                LocalDate.of(2026, 11, 8));
        assertThat(days).extracting(DashboardDTO.DailyRevenue::ticketRevenue)
                .containsExactly(0L, 100L, 0L, 0L, 200L, 0L, 0L);
        assertThat(days).extracting(DashboardDTO.DailyRevenue::fnbRevenue)
                .containsExactly(0L, 10L, 0L, 0L, 20L, 0L, 0L);
    }

    @Test
    void kpisAreSumsOfDailyRows() {
        when(queries.dailyRevenue(DEFAULT_FROM, DEFAULT_TO)).thenReturn(List.of(
                new AnalyticsRows.DailyRevenue(LocalDate.of(2026, 11, 3), 100, 10),
                new AnalyticsRows.DailyRevenue(LocalDate.of(2026, 11, 6), 200, 20)));
        when(queries.ticketsSold(DEFAULT_FROM, DEFAULT_TO)).thenReturn(7L);
        when(queries.fnbOrderCount(DEFAULT_FROM, DEFAULT_TO)).thenReturn(3L);

        DashboardDTO.Kpis kpis = service.getDashboard(null, null).kpis();

        assertThat(kpis.ticketRevenue()).isEqualTo(300L);
        assertThat(kpis.fnbRevenue()).isEqualTo(30L);
        assertThat(kpis.totalRevenue()).isEqualTo(330L);
        assertThat(kpis.ticketsSold()).isEqualTo(7L);
        assertThat(kpis.fnbOrders()).isEqualTo(3L);
    }

    @Test
    void occupancyIsZeroWhenNoCapacity() {
        when(queries.occupancy(DEFAULT_FROM, NOW)).thenReturn(new AnalyticsRows.Occupancy(0, 0));

        assertThat(service.getDashboard(null, null).kpis().occupancyRate()).isEqualTo(0.0);
    }

    @Test
    void occupancyIsSeatsSoldOverCapacity() {
        when(queries.occupancy(DEFAULT_FROM, NOW)).thenReturn(new AnalyticsRows.Occupancy(150, 200));

        assertThat(service.getDashboard(null, null).kpis().occupancyRate()).isEqualTo(0.75);
    }

    @Test
    void occupancyIsRoundedToFourDecimals() {
        when(queries.occupancy(DEFAULT_FROM, NOW)).thenReturn(new AnalyticsRows.Occupancy(1, 3));

        assertThat(service.getDashboard(null, null).kpis().occupancyRate()).isEqualTo(0.3333);
    }

    @Test
    void genreShareSumsToOne() {
        when(queries.genreTickets(DEFAULT_FROM, DEFAULT_TO)).thenReturn(List.of(
                new AnalyticsRows.GenreTickets(1, "Action", 30),
                new AnalyticsRows.GenreTickets(2, "Drama", 10)));

        List<DashboardDTO.GenreShare> shares = service.getDashboard(null, null).genreShare();

        assertThat(shares).containsExactly(
                new DashboardDTO.GenreShare(1, "Action", 30, 0.75),
                new DashboardDTO.GenreShare(2, "Drama", 10, 0.25));
    }

    @Test
    void genreShareIsSortedDescendingWithTiesByGenreId() {
        when(queries.genreTickets(DEFAULT_FROM, DEFAULT_TO)).thenReturn(List.of(
                new AnalyticsRows.GenreTickets(7, "Horror", 10),
                new AnalyticsRows.GenreTickets(5, "Comedy", 10),
                new AnalyticsRows.GenreTickets(2, "Action", 30)));

        List<DashboardDTO.GenreShare> shares = service.getDashboard(null, null).genreShare();

        assertThat(shares).containsExactly(
                new DashboardDTO.GenreShare(2, "Action", 30, 0.6),
                new DashboardDTO.GenreShare(5, "Comedy", 10, 0.2),
                new DashboardDTO.GenreShare(7, "Horror", 10, 0.2));
    }

    @Test
    void genreShareIsEmptyWhenNoGenreTickets() {
        assertThat(service.getDashboard(null, null).genreShare()).isEmpty();
    }

    @Test
    void topMoviesAreMappedInQueryOrder() {
        when(queries.topMovies(DEFAULT_FROM, DEFAULT_TO, 5)).thenReturn(List.of(
                new AnalyticsRows.TopMovie(9, "Dune", "http://p/dune.jpg", 12, 1_200_000),
                new AnalyticsRows.TopMovie(4, "Alien", null, 5, 500_000)));

        assertThat(service.getDashboard(null, null).topMovies()).containsExactly(
                new DashboardDTO.TopMovie(9, "Dune", "http://p/dune.jpg", 12, 1_200_000),
                new DashboardDTO.TopMovie(4, "Alien", null, 5, 500_000));
    }

    @Test
    void rejectsFromAfterTo() {
        assertThatThrownBy(() -> service.getDashboard(LocalDate.of(2026, 11, 8), LocalDate.of(2026, 11, 1)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void rejectsRangeOver92Days() {
        LocalDate to = LocalDate.of(2026, 11, 8);

        assertThatThrownBy(() -> service.getDashboard(to.minusDays(92), to))
                .isInstanceOf(BadRequestException.class);
        assertThatCode(() -> service.getDashboard(to.minusDays(91), to)).doesNotThrowAnyException();
    }
}
