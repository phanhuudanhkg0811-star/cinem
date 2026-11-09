package com.example.cinem.revenue.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import com.example.cinem.revenue.dto.DashboardDTO;
import com.example.cinem.revenue.service.RevenueAnalyticsService;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/admin/analytics")
@RequiredArgsConstructor
public class AnalyticsDashboardController {

    private final RevenueAnalyticsService analyticsService;

    @GetMapping("/dashboard")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<DashboardDTO>> dashboard(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getDashboard(from, to)));
    }
}
