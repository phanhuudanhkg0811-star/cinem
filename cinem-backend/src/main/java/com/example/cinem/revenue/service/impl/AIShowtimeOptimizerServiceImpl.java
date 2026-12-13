package com.example.cinem.revenue.service.impl;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.dto.ScheduleItemDTO;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.ScreeningRoomRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.ShowtimeSchedulingService;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.revenue.dto.HeatmapDTO;
import com.example.cinem.revenue.dto.ModelInfoDTO;
import com.example.cinem.revenue.dto.ScheduleProposalDTO;
import com.example.cinem.revenue.service.AIShowtimeOptimizerService;
import com.example.cinem.revenue.service.optimization.ForecastClient;
import com.example.cinem.revenue.service.optimization.ForecastUnavailableException;
import com.example.cinem.revenue.service.optimization.ScheduleExplainer;
import com.example.cinem.revenue.service.optimization.ShowtimeDailyCapPolicy;
import com.example.cinem.revenue.service.optimization.ScheduleProposalContractValidator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.Callable;

@Slf4j
@Service
@RequiredArgsConstructor
public class AIShowtimeOptimizerServiceImpl implements AIShowtimeOptimizerService {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM");
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String INVALID_FORECAST_RESPONSE =
            "Dịch vụ dự báo UC17 trả về dữ liệu không hợp lệ.";
    private static final String INVALID_FORECAST_REQUEST =
            "Yêu cầu tới dịch vụ dự báo UC17 không hợp lệ.";

    private final ForecastClient forecastClient;
    private final ScheduleExplainer scheduleExplainer;
    private final ShowtimeSchedulingService showtimeSchedulingService;
    private final ShowtimeRepository showtimeRepository;
    private final ScreeningRoomRepository screeningRoomRepository;
    private final ShowtimeDailyCapPolicy showtimeDailyCapPolicy;
    private final ScheduleProposalContractValidator scheduleProposalContractValidator;
    private final ObjectMapper objectMapper;

    @Override
    public ScheduleProposalDTO propose(LocalDate weekStart) {
        ScheduleProposalDTO proposal = callForecast(
                () -> forecastClient.propose(weekStart),
                ScheduleProposalDTO.class);
        if (!weekStart.equals(proposal.weekStart())) {
            throw new IllegalStateException(INVALID_FORECAST_RESPONSE);
        }
        scheduleProposalContractValidator.validate(weekStart, proposal.items());
        String explanation = scheduleExplainer.explain(proposal);
        return new ScheduleProposalDTO(
                proposal.weekStart(),
                proposal.modelVersion(),
                proposal.items(),
                proposal.totalExpectedRevenue(),
                proposal.baselineExpectedRevenue(),
                proposal.upliftPercent(),
                proposal.warnings(),
                explanation);
    }

    @Override
    public HeatmapDTO heatmap(int days) {
        return callForecast(() -> forecastClient.heatmap(days), HeatmapDTO.class);
    }

    @Override
    public ModelInfoDTO modelInfo() {
        try {
            return readForecast(forecastClient.modelInfo(), ModelInfoDTO.class);
        } catch (Exception ex) {
            // The model endpoint is diagnostic: backend availability must not
            // make the admin page fail just because readiness cannot be read.
            log.warn("Cannot read UC17 model info; returning ready=false: {}", ex.getMessage());
            return new ModelInfoDTO(false, null, null, null, null);
        }
    }

    /**
     * Applies every item in one outer transaction. A RuntimeException from
     * UC14 aborts this method and marks the whole transaction for rollback.
     */
    @Override
    @Transactional
    public List<ScheduleItemDTO> apply(List<CreateShowtimeRequest> items) {
        screeningRoomRepository.findAllActiveForUpdate();
        showtimeDailyCapPolicy.validate(
                existingShowtimes(items),
                items);

        List<ScheduleItemDTO> created = new java.util.ArrayList<>(items.size());
        for (int index = 0; index < items.size(); index++) {
            CreateShowtimeRequest item = items.get(index);
            try {
                created.add(showtimeSchedulingService.create(item));
            } catch (RuntimeException ex) {
                throw withItemContext(index, items.size(), item, ex);
            }
        }
        return List.copyOf(created);
    }

    private List<Showtime> existingShowtimes(List<CreateShowtimeRequest> items) {
        LocalDate fromDate = items.stream()
                .map(CreateShowtimeRequest::date)
                .min(LocalDate::compareTo)
                .orElseThrow();
        LocalDate toDate = items.stream()
                .map(CreateShowtimeRequest::date)
                .max(LocalDate::compareTo)
                .orElseThrow()
                .plusDays(1);
        return showtimeRepository.findStartingBetween(
                fromDate.atStartOfDay(VIETNAM_ZONE).toInstant(),
                toDate.atStartOfDay(VIETNAM_ZONE).toInstant());
    }

    private <T> T callForecast(Callable<String> request, Class<T> responseType) {
        try {
            return readForecast(request.call(), responseType);
        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode().value() == HttpStatus.BAD_REQUEST.value()) {
                throw new BadRequestException(forecastErrorMessage(ex));
            }
            throw ex;
        } catch (ForecastUnavailableException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException(INVALID_FORECAST_RESPONSE, ex);
        }
    }

    private <T> T readForecast(String rawJson, Class<T> responseType) {
        if (rawJson == null || rawJson.isBlank()) {
            throw new IllegalStateException(INVALID_FORECAST_RESPONSE);
        }
        T parsed = objectMapper.readValue(rawJson, responseType);
        if (parsed == null) {
            throw new IllegalStateException(INVALID_FORECAST_RESPONSE);
        }
        return parsed;
    }

    private String forecastErrorMessage(RestClientResponseException ex) {
        String body = ex.getResponseBodyAsString();
        if (body == null || body.isBlank()) {
            return INVALID_FORECAST_REQUEST;
        }
        try {
            java.util.Map<?, ?> parsed = objectMapper.readValue(body, java.util.Map.class);
            Object rawMessage = parsed.get("message");
            String message = rawMessage instanceof String value ? value.trim() : "";
            return message.isBlank() ? INVALID_FORECAST_REQUEST : message;
        } catch (RuntimeException parseError) {
            return INVALID_FORECAST_REQUEST;
        }
    }

    private RuntimeException withItemContext(
            int zeroBasedIndex,
            int total,
            CreateShowtimeRequest item,
            RuntimeException cause) {
        String context = String.format(
                "Suất %d/%d (Phòng %s, %s %s): ",
                zeroBasedIndex + 1,
                total,
                item.roomId(),
                formatDate(item.date()),
                formatTime(item.startTime()));
        String message = context + (cause.getMessage() == null ? "Lỗi không xác định." : cause.getMessage());

        if (cause instanceof BadRequestException) {
            return new BadRequestException(message);
        }
        if (cause instanceof ResourceNotFoundException) {
            return new ResourceNotFoundException(message);
        }
        if (cause instanceof ConflictException) {
            return new ConflictException(message);
        }
        return new IllegalStateException(message, cause);
    }

    private static String formatDate(LocalDate date) {
        return date == null ? "??/??" : DATE_FORMAT.format(date);
    }

    private static String formatTime(LocalTime time) {
        return time == null ? "??:??" : TIME_FORMAT.format(time);
    }
}
