package com.example.cinem.revenue.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import com.example.cinem.revenue.dto.PricingRuleDTO;
import com.example.cinem.revenue.dto.PricingRuleRequest;
import com.example.cinem.revenue.entity.AdjustmentType;
import com.example.cinem.revenue.entity.PricingRuleType;
import com.example.cinem.revenue.service.PricingCalculationService;
import com.example.cinem.revenue.service.PricingRuleService;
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
class PricingRuleControllerTest {

    @Mock PricingRuleService ruleService;
    @Mock PricingCalculationService calculationService;

    @Test
    void create_passesPrincipalIdAndReturns201() {
        PricingRuleController controller = new PricingRuleController(ruleService, calculationService);
        PricingRuleRequest request = new PricingRuleRequest("Weekend", PricingRuleType.DAY_OF_WEEK,
                AdjustmentType.PERCENT, 10, null, null, null, null, null, null, null,
                LocalDate.of(2026, 1, 1), null, 1);
        PricingRuleDTO dto = org.mockito.Mockito.mock(PricingRuleDTO.class);
        UserPrincipal principal = UserPrincipal.builder().id(42L).build();
        when(ruleService.create(request, 42L)).thenReturn(dto);

        ResponseEntity<ApiResponse<PricingRuleDTO>> response = controller.create(request, principal);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody().data()).isSameAs(dto);
        verify(ruleService).create(request, 42L);
    }

    @Test
    void allEndpointsRequireAdmin() {
        List<Method> mappings = mappingMethods();
        assertThat(mappings).hasSize(8);
        assertThat(mappings).allSatisfy(m -> assertThat(m.isAnnotationPresent(PreAuthAdmin.class))
                .as(m.getName()).isTrue());
    }

    @Test
    void noDeleteMapping() {
        assertThat(Arrays.stream(PricingRuleController.class.getDeclaredMethods())
                .noneMatch(m -> m.isAnnotationPresent(DeleteMapping.class))).isTrue();
    }

    private static List<Method> mappingMethods() {
        return Arrays.stream(PricingRuleController.class.getDeclaredMethods())
                .filter(m -> m.isAnnotationPresent(GetMapping.class)
                        || m.isAnnotationPresent(PostMapping.class)
                        || m.isAnnotationPresent(PutMapping.class)
                        || m.isAnnotationPresent(PatchMapping.class))
                .toList();
    }
}
