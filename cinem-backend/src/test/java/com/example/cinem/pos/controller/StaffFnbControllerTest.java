package com.example.cinem.pos.controller;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthStaff;
import com.example.cinem.pos.dto.FnbPickupDTO;
import com.example.cinem.pos.service.StaffFnbService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;

import java.lang.reflect.Method;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StaffFnbControllerTest {

    @Mock StaffFnbService staffFnbService;

    private final UserPrincipal staff = UserPrincipal.builder().id(3L).build();

    @Test
    void fulfill_passesCurrentStaffId() {
        StaffFnbController controller = new StaffFnbController(staffFnbService);
        FnbPickupDTO dto = new FnbPickupDTO(1L, "FNB-ABCD2345", "STANDALONE", null, List.of(), null, null, null,
                null, null, List.of(), 0, "CASH", "FULFILLED", null, null, null);
        when(staffFnbService.fulfill("FNB-ABCD2345", 3L)).thenReturn(dto);

        ResponseEntity<ApiResponse<FnbPickupDTO>> response = controller.fulfill("FNB-ABCD2345", staff);

        assertThat(response.getBody().data()).isSameAs(dto);
    }

    @Test
    void listOrders_delegatesAllParameters() {
        StaffFnbController controller = new StaffFnbController(staffFnbService);
        PageResponse<FnbPickupDTO> page = new PageResponse<>(List.of(), 2, 10, 0, 0);
        LocalDate from = LocalDate.of(2026, 11, 1);
        LocalDate to = LocalDate.of(2026, 11, 9);
        when(staffFnbService.listOrders("PENDING", from, to, "an", 2, 10)).thenReturn(page);

        ResponseEntity<ApiResponse<PageResponse<FnbPickupDTO>>> response =
                controller.listOrders("PENDING", from, to, "an", 2, 10);

        assertThat(response.getBody().data()).isSameAs(page);
        verify(staffFnbService).listOrders("PENDING", from, to, "an", 2, 10);
    }

    @Test
    void allEndpointsRequireStaffOrAdmin() {
        List<Method> mappings = Arrays.stream(StaffFnbController.class.getDeclaredMethods())
                .filter(m -> m.isAnnotationPresent(PostMapping.class) || m.isAnnotationPresent(GetMapping.class))
                .toList();

        assertThat(mappings).hasSize(3);
        assertThat(mappings).allSatisfy(m -> assertThat(m.isAnnotationPresent(PreAuthStaff.class))
                .as(m.getName()).isTrue());
    }
}
