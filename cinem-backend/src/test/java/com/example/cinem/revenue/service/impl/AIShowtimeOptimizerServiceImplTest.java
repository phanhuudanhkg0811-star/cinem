package com.example.cinem.revenue.service.impl;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.ScreeningRoomRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.ShowtimeSchedulingService;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.revenue.service.optimization.ForecastClient;
import com.example.cinem.revenue.service.optimization.ScheduleExplainer;
import com.example.cinem.revenue.service.optimization.ScheduleProposalContractValidator;
import com.example.cinem.revenue.service.optimization.ShowtimeDailyCapPolicy;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AIShowtimeOptimizerServiceImplTest {

    @Mock
    private ForecastClient forecastClient;

    @Mock
    private ShowtimeSchedulingService showtimeSchedulingService;

    @Mock
    private ShowtimeRepository showtimeRepository;

    @Mock
    private ScreeningRoomRepository screeningRoomRepository;

    private AIShowtimeOptimizerServiceImpl service;

    @BeforeEach
    void setUp() {
        ObjectMapper objectMapper = new ObjectMapper();
        ScheduleExplainer explainer = new ScheduleExplainer(
                objectMapper,
                "",
                "gemini-2.5-flash");
        service = new AIShowtimeOptimizerServiceImpl(
                forecastClient,
                explainer,
                showtimeSchedulingService,
                showtimeRepository,
                screeningRoomRepository,
                new ShowtimeDailyCapPolicy(),
                new ScheduleProposalContractValidator(),
                objectMapper);
    }

    @Test
    void propose_returnsForecastProposalWhenGeminiKeyIsMissing() {
        LocalDate weekStart = LocalDate.of(2027, 1, 4);
        when(forecastClient.propose(weekStart)).thenReturn("""
                {
                  "weekStart": "2027-01-04",
                  "modelVersion": "test-model",
                  "items": [],
                  "totalExpectedRevenue": 120000,
                  "baselineExpectedRevenue": 100000,
                  "upliftPercent": 20.0,
                  "warnings": [],
                  "explanation": null
                }
                """);

        var proposal = service.propose(weekStart);

        assertThat(proposal.weekStart()).isEqualTo(weekStart);
        assertThat(proposal.modelVersion()).isEqualTo("test-model");
        assertThat(proposal.totalExpectedRevenue()).isEqualTo(120000);
        assertThat(proposal.explanation()).isNull();
        verify(forecastClient).propose(weekStart);
        verifyNoInteractions(showtimeSchedulingService);
    }

    @Test
    void apply_rejectsBatchThatExceedsTheDailyMovieCapBeforeCreatingItems() {
        LocalDate day = LocalDate.of(2027, 1, 4);
        Instant existingStart = day.atTime(10, 0)
                .atZone(ZoneId.of("Asia/Ho_Chi_Minh"))
                .toInstant();
        Showtime existing = Showtime.builder()
                .movie(Movie.builder().id(10L).build())
                .startTime(existingStart)
                .endTime(existingStart.plusSeconds(7_200))
                .status("SCHEDULED")
                .build();
        when(showtimeRepository.findStartingBetween(any(), any())).thenReturn(List.of(existing));

        List<CreateShowtimeRequest> items = List.of(
                new CreateShowtimeRequest(10L, 1L, day, LocalTime.of(14, 0), 90000),
                new CreateShowtimeRequest(20L, 1L, day, LocalTime.of(18, 0), 90000));

        assertThatThrownBy(() -> service.apply(items))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("phim 10 có 2/3 suất");
        verifyNoInteractions(showtimeSchedulingService);
    }
}
