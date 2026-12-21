package com.example.cinem.revenue.controller;

import com.example.cinem.catalog.dto.ScheduleItemDTO;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;
import com.example.cinem.revenue.service.AIShowtimeOptimizerService;
import com.example.cinem.revenue.service.optimization.ForecastUnavailableException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ShowtimeOptimizationControllerTest {

    private static final String BASE_PATH = "/v1/admin/ai/schedule-optimization";
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AIShowtimeOptimizerService optimizerService;

    @AfterEach
    void resetMocks() {
        reset(optimizerService);
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"ROLE_STAFF", "ROLE_CUSTOMER"})
    void nonAdmin_cannotAccessOptimizationEndpoints(Role role) throws Exception {
        LocalDate weekStart = LocalDate.now(VIETNAM_ZONE)
                .with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));

        mockMvc.perform(get(BASE_PATH + "/model")
                        .with(authenticatedAs(role)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(post(BASE_PATH + "/propose")
                        .with(authenticatedAs(role))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"weekStart\":\"" + weekStart + "\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(post(BASE_PATH + "/apply")
                        .with(authenticatedAs(role))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"movieId\":1,\"roomId\":2,\"date\":\"2027-01-19\",\"startTime\":\"10:00\",\"basePrice\":90000}]}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));

        verifyNoInteractions(optimizerService);
    }

    @Test
    void propose_rejectsNonMondayWeekStart() throws Exception {
        mockMvc.perform(post(BASE_PATH + "/propose")
                        .with(authenticatedAs(Role.ROLE_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"weekStart\":\"2027-01-06\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        verifyNoInteractions(optimizerService);
    }

    @Test
    void apply_rejectsEmptyItems() throws Exception {
        mockMvc.perform(post(BASE_PATH + "/apply")
                        .with(authenticatedAs(Role.ROLE_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        verifyNoInteractions(optimizerService);
    }

    @Test
    void apply_returns409WhenSchedulingServiceReportsConflict() throws Exception {
        when(optimizerService.apply(any()))
                .thenThrow(new ConflictException("Suất 2/2 (Phòng 2, 19/12 10:00): phòng bị trùng."));

        String body = """
                {
                  "items": [
                    {
                      "movieId": 1,
                      "roomId": 2,
                      "date": "2027-01-19",
                      "startTime": "10:00",
                      "basePrice": 90000
                    }
                  ]
                }
                """;

        mockMvc.perform(post(BASE_PATH + "/apply")
                        .with(authenticatedAs(Role.ROLE_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(
                        "Suất 2/2 (Phòng 2, 19/12 10:00): phòng bị trùng."));
    }

    @Test
    void apply_returnsCreatedScheduleItemsWhenServiceSucceeds() throws Exception {
        Instant start = LocalDate.of(2027, 1, 19)
                .atTime(10, 0)
                .atZone(VIETNAM_ZONE)
                .toInstant();
        when(optimizerService.apply(any())).thenReturn(List.of(new ScheduleItemDTO(
                7001L,
                1L,
                "Movie 1",
                2L,
                "Room 2",
                "2D",
                start,
                start.plusSeconds(7_200),
                start.plusSeconds(8_100),
                90000,
                "SCHEDULED")));

        mockMvc.perform(post(BASE_PATH + "/apply")
                        .with(authenticatedAs(Role.ROLE_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"movieId\":1,\"roomId\":2,\"date\":\"2027-01-19\",\"startTime\":\"10:00\",\"basePrice\":90000}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].id").value(7001))
                .andExpect(jsonPath("$.data[0].status").value("SCHEDULED"));
    }

    @Test
    void apply_returns404WhenMovieOrRoomIsMissing() throws Exception {
        when(optimizerService.apply(any()))
                .thenThrow(new ResourceNotFoundException("Missing movie or screening room."));

        mockMvc.perform(post(BASE_PATH + "/apply")
                        .with(authenticatedAs(Role.ROLE_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"movieId\":999999,\"roomId\":2,\"date\":\"2027-01-19\",\"startTime\":\"10:00\",\"basePrice\":90000}]}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void apply_returns400WhenUc14RuleIsInvalid() throws Exception {
        when(optimizerService.apply(any()))
                .thenThrow(new BadRequestException("Showtime violates UC14 rules."));

        mockMvc.perform(post(BASE_PATH + "/apply")
                        .with(authenticatedAs(Role.ROLE_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"movieId\":1,\"roomId\":2,\"date\":\"2027-01-19\",\"startTime\":\"07:00\",\"basePrice\":90000}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void propose_returns503WhenForecastServiceIsUnavailable() throws Exception {
        LocalDate weekStart = LocalDate.now(VIETNAM_ZONE)
                .with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));
        when(optimizerService.propose(weekStart))
                .thenThrow(new ForecastUnavailableException("UC17 forecast unavailable.", new RuntimeException()));

        mockMvc.perform(post(BASE_PATH + "/propose")
                        .with(authenticatedAs(Role.ROLE_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"weekStart\":\"" + weekStart + "\"}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("UC17 forecast unavailable."));
    }

    private static RequestPostProcessor authenticatedAs(Role role) {
        UserPrincipal principal = UserPrincipal.builder()
                .id(9000L)
                .email(role.name().toLowerCase() + "@test.cinem.vn")
                .password("")
                .fullName("UC17 Test User")
                .role(role)
                .status(UserStatus.ACTIVE)
                .authorities(List.of(new SimpleGrantedAuthority(role.getAuthority())))
                .build();
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                principal.getAuthorities());
        return authentication(authentication);
    }
}
