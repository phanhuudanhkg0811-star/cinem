package com.example.cinem.ticketing.controller;

import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.common.exception.GlobalExceptionHandler;
import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;
import com.example.cinem.ticketing.service.BookingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.lang.reflect.Method;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class BookingControllerTest {

    @Mock
    private BookingService bookingService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        BookingController controller = new BookingController(bookingService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("POST /v1/bookings returns 201 Created for valid booking request")
    void createBooking_validRequest_returns201() throws Exception {
        BookingOrderResponse mockResponse = new BookingOrderResponse(
                101L, "CNM-20261116-ABCD", 10L, "Dune 2", null,
                "Room 1", "2D", Instant.now().toString(),
                100000, 0, 0, 100000, "PAID",
                "Khach A", "a@cinem.vn", "0900000000", "MOCK_FALLBACK",
                List.of(), List.of(), Instant.now()
        );
        when(bookingService.createBooking(any(CreateBookingRequest.class), isNull())).thenReturn(mockResponse);

        String json = """
                {
                  "showtimeId": 10,
                  "seatIds": [1],
                  "clientToken": "tok-1",
                  "paymentMethod": "MOCK_FALLBACK",
                  "guestName": "Khach A",
                  "guestEmail": "a@cinem.vn",
                  "guestPhone": "0900000000"
                }
                """;

        mockMvc.perform(post("/v1/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.orderCode").value("CNM-20261116-ABCD"));
    }

    @Test
    @DisplayName("POST /v1/bookings returns 400 Bad Request when seatIds is empty")
    void createBooking_emptySeats_returns400() throws Exception {
        String json = """
                {
                  "showtimeId": 10,
                  "seatIds": [],
                  "clientToken": "tok-1",
                  "paymentMethod": "MOCK_FALLBACK"
                }
                """;

        mockMvc.perform(post("/v1/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data.seatIds").value("Vui lòng chọn ít nhất một ghế."));
    }

    @Test
    @DisplayName("Plan 06 / B005: POST /v1/bookings rejects more than 8 seats with 400 Bad Request")
    void createBooking_moreThanEightSeats_returns400() throws Exception {
        String json = """
                {
                  "showtimeId": 10,
                  "seatIds": [1, 2, 3, 4, 5, 6, 7, 8, 9],
                  "clientToken": "tok-1",
                  "paymentMethod": "MOCK_FALLBACK"
                }
                """;

        mockMvc.perform(post("/v1/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data.seatIds").value("Mỗi lần đặt chỉ được chọn tối đa 8 ghế."));
    }

    @Test
    @DisplayName("Plan 06 / B009: POST /v1/bookings is restricted to STAFF and ADMIN roles via @PreAuthorize")
    void createBooking_hasStaffOrAdminPreAuthorize() throws Exception {
        Method method = BookingController.class.getMethod(
                "createBooking", CreateBookingRequest.class, com.example.cinem.common.security.UserPrincipal.class);
        PreAuthorize preAuthorize = method.getAnnotation(PreAuthorize.class);
        assertThat(preAuthorize).isNotNull();
        assertThat(preAuthorize.value()).contains("STAFF").contains("ADMIN");
    }

    @Test
    @DisplayName("Plan 06 / B008: GET /v1/bookings/{orderCode} delegates authorization and maps ForbiddenException to 403")
    void getBooking_unauthorized_returns403() throws Exception {
        when(bookingService.getBookingByOrderCodeAuthorized(eq("CNM-SECRET"), isNull(), isNull(), isNull(), isNull()))
                .thenThrow(new ForbiddenException("Không có quyền xem đơn hàng này."));

        mockMvc.perform(get("/v1/bookings/CNM-SECRET"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));
    }
}
