package com.example.cinem.revenue.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import com.example.cinem.revenue.dto.DashboardDTO;
import com.example.cinem.revenue.service.RevenueAnalyticsService;
import java.lang.reflect.Method;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;

@ExtendWith(MockitoExtension.class)
class AnalyticsDashboardControllerTest {

    @Mock RevenueAnalyticsService analyticsService;

    @Test
    void dashboard_delegatesDatesAndWrapsResponse() {
        AnalyticsDashboardController controller = new AnalyticsDashboardController(analyticsService);
        LocalDate from = LocalDate.of(2026, 11, 2);
        LocalDate to = LocalDate.of(2026, 11, 8);
        DashboardDTO dto = org.mockito.Mockito.mock(DashboardDTO.class);
        when(analyticsService.getDashboard(from, to)).thenReturn(dto);

        ResponseEntity<ApiResponse<DashboardDTO>> response = controller.dashboard(from, to);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody().data()).isSameAs(dto);
        verify(analyticsService).getDashboard(from, to);
    }

    @Test
    void allEndpointsRequireAdmin() {
        List<Method> mappings = Arrays.stream(AnalyticsDashboardController.class.getDeclaredMethods())
                .filter(m -> m.isAnnotationPresent(GetMapping.class)
                        || m.isAnnotationPresent(PostMapping.class)
                        || m.isAnnotationPresent(PutMapping.class)
                        || m.isAnnotationPresent(PatchMapping.class)
                        || m.isAnnotationPresent(DeleteMapping.class))
                .toList();
        assertThat(mappings).isNotEmpty();
        assertThat(mappings).allSatisfy(m -> assertThat(m.isAnnotationPresent(PreAuthAdmin.class))
                .as(m.getName()).isTrue());
    }
}
