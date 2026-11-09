package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthStaff;
import com.example.cinem.ticketing.dto.CheckinOutcome;
import com.example.cinem.ticketing.dto.CheckinRequest;
import com.example.cinem.ticketing.dto.CheckinResultDTO;
import com.example.cinem.ticketing.dto.ManualCheckinRequest;
import com.example.cinem.ticketing.service.TicketCheckinService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;

import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TicketCheckinControllerTest {

    @Mock TicketCheckinService checkinService;

    private final UserPrincipal staff = UserPrincipal.builder().id(3L).build();

    private static CheckinResultDTO result(CheckinOutcome outcome) {
        return new CheckinResultDTO(outcome, outcome.isAdmitted(), outcome.getDefaultMessage(), "QR",
                null, List.of(), null, null, null);
    }

    @Test
    void checkIn_passesStaffIdAndReturnsDeniedResultAs200() {
        TicketCheckinController controller = new TicketCheckinController(checkinService);
        CheckinResultDTO denied = result(CheckinOutcome.ALREADY_USED);
        when(checkinService.checkInByQr("payload", "GATE-1", 3L)).thenReturn(denied);

        ResponseEntity<ApiResponse<CheckinResultDTO>> response =
                controller.checkIn(new CheckinRequest("payload", "GATE-1"), staff);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody().data()).isSameAs(denied);
        assertThat(response.getBody().message()).isEqualTo(CheckinOutcome.ALREADY_USED.getDefaultMessage());
    }

    @Test
    void manualCheckIn_delegatesTicketCode() {
        TicketCheckinController controller = new TicketCheckinController(checkinService);
        when(checkinService.checkInByCode("TCK-1A2B3C4D", null, 3L)).thenReturn(result(CheckinOutcome.ADMITTED));

        controller.manualCheckIn(new ManualCheckinRequest("TCK-1A2B3C4D", null), staff);

        verify(checkinService).checkInByCode("TCK-1A2B3C4D", null, 3L);
    }

    @Test
    void allEndpointsRequireStaffOrAdmin() {
        List<Method> mappings = Arrays.stream(TicketCheckinController.class.getDeclaredMethods())
                .filter(m -> m.isAnnotationPresent(PostMapping.class))
                .toList();

        assertThat(mappings).hasSize(2);
        assertThat(mappings).allSatisfy(m -> assertThat(m.isAnnotationPresent(PreAuthStaff.class))
                .as(m.getName()).isTrue());
    }
}
