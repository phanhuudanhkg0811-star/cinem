package com.example.cinem.revenue.service.impl;

import com.example.cinem.catalog.service.ShowtimeSchedulingService;
import com.example.cinem.revenue.service.optimization.ForecastClient;
import com.example.cinem.revenue.service.optimization.ScheduleExplainer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AIShowtimeOptimizerServiceImplTest {

    @Mock
    private ForecastClient forecastClient;

    @Mock
    private ShowtimeSchedulingService showtimeSchedulingService;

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
}
