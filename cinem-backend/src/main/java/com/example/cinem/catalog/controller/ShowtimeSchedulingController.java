package com.example.cinem.catalog.controller;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.dto.ScheduleItemDTO;
import com.example.cinem.catalog.dto.ShowtimeDTO;
import com.example.cinem.catalog.service.MovieCatalogService;
import com.example.cinem.catalog.service.ShowtimeSchedulingService;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.annotation.PreAuthStaff;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/v1/showtimes")
@RequiredArgsConstructor
public class ShowtimeSchedulingController {

    private final MovieCatalogService movieCatalogService;
    private final ShowtimeSchedulingService schedulingService;

    // ---- Public ----

    @GetMapping
    public ResponseEntity<ApiResponse<List<ShowtimeDTO>>> showtimes(
            @RequestParam Long movieId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.ok(movieCatalogService.showtimes(movieId, date)));
    }

    // ---- Management (staff) ----

    @GetMapping("/schedule")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<List<ScheduleItemDTO>>> schedule(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.ok(schedulingService.schedule(date)));
    }

    @PostMapping
    @PreAuthStaff
    public ResponseEntity<ApiResponse<ScheduleItemDTO>> create(@Valid @RequestBody CreateShowtimeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thêm suất chiếu thành công.", schedulingService.create(request)));
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<ScheduleItemDTO>> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Đã hủy suất chiếu.", schedulingService.cancel(id)));
    }
}
