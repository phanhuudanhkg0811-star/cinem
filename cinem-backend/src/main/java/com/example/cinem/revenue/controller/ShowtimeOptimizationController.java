package com.example.cinem.revenue.controller;

import com.example.cinem.catalog.dto.ScheduleItemDTO;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import com.example.cinem.revenue.dto.ApplyScheduleRequest;
import com.example.cinem.revenue.dto.HeatmapDTO;
import com.example.cinem.revenue.dto.ModelInfoDTO;
import com.example.cinem.revenue.dto.ProposeScheduleRequest;
import com.example.cinem.revenue.dto.ScheduleProposalDTO;
import com.example.cinem.revenue.service.AIShowtimeOptimizerService;
import com.example.cinem.revenue.service.optimization.ForecastUnavailableException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

@RestController
@RequestMapping("/v1/admin/ai/schedule-optimization")
@PreAuthAdmin
@RequiredArgsConstructor
public class ShowtimeOptimizationController {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String DEFAULT_HEATMAP_DAYS = "28";
    private static final int MIN_HEATMAP_DAYS = 7;
    private static final int MAX_HEATMAP_DAYS = 120;

    private final AIShowtimeOptimizerService optimizerService;

    @PostMapping("/propose")
    public ResponseEntity<ApiResponse<ScheduleProposalDTO>> propose(
            @Valid @RequestBody ProposeScheduleRequest request) {
        validateWeekStart(request.weekStart());
        return ResponseEntity.ok(ApiResponse.ok(optimizerService.propose(request.weekStart())));
    }

    @PostMapping("/apply")
    public ResponseEntity<ApiResponse<List<ScheduleItemDTO>>> apply(
            @Valid @RequestBody ApplyScheduleRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Áp dụng lịch chiếu thành công.",
                optimizerService.apply(request.items())));
    }

    @GetMapping("/heatmap")
    public ResponseEntity<ApiResponse<HeatmapDTO>> heatmap(
            @RequestParam(defaultValue = DEFAULT_HEATMAP_DAYS) int days) {
        validateHeatmapDays(days);
        return ResponseEntity.ok(ApiResponse.ok(optimizerService.heatmap(days)));
    }

    @GetMapping("/model")
    public ResponseEntity<ApiResponse<ModelInfoDTO>> modelInfo() {
        return ResponseEntity.ok(ApiResponse.ok(optimizerService.modelInfo()));
    }

    @ExceptionHandler(ForecastUnavailableException.class)
    public ResponseEntity<ApiResponse<Void>> handleForecastUnavailable(
            ForecastUnavailableException ex) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(ApiResponse.error(ex.getMessage()));
    }

    private void validateWeekStart(LocalDate weekStart) {
        if (weekStart.getDayOfWeek() != DayOfWeek.MONDAY) {
            throw new BadRequestException("weekStart phải là thứ Hai.");
        }

        LocalDate currentWeekStart = LocalDate.now(VIETNAM_ZONE)
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        if (weekStart.isBefore(currentWeekStart)) {
            throw new BadRequestException("weekStart không được trước tuần hiện tại.");
        }
    }

    private void validateHeatmapDays(int days) {
        if (days < MIN_HEATMAP_DAYS || days > MAX_HEATMAP_DAYS) {
            throw new BadRequestException(
                    "days phải nằm trong khoảng " + MIN_HEATMAP_DAYS + "-" + MAX_HEATMAP_DAYS + ".");
        }
    }
}
