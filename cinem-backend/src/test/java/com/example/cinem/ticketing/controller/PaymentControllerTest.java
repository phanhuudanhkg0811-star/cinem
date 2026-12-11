package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.ticketing.dto.*;
import com.example.cinem.ticketing.service.PaymentGatewayService;
import com.example.cinem.ticketing.service.PaymentIdempotencyService;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import java.util.function.Supplier;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentControllerTest {

    @Mock
    private PaymentGatewayService paymentGatewayService;

    @Mock
    private PaymentIdempotencyService paymentIdempotencyService;

    @Mock
    private HttpServletRequest httpRequest;

    private PaymentController controller;

    @BeforeEach
    void setUp() {
        controller = new PaymentController(paymentGatewayService, paymentIdempotencyService);
    }

    @Test
    @DisplayName("POST /create-url returns 201 Created with PaymentUrlResponse")
    void testCreatePaymentUrl() {
        PaymentUrlResponse mockResponse = new PaymentUrlResponse(
                "CNM-20261110-001", "https://sandbox.vnpayment.vn/pay", "VNPAY", 150000, Instant.now());
        when(paymentGatewayService.createPaymentUrl(any(), any())).thenReturn(mockResponse);
        when(paymentIdempotencyService.executeIdempotent(any(), any(), any(), any()))
                .thenAnswer(inv -> {
                    Supplier<PaymentUrlResponse> supplier = inv.getArgument(3);
                    return supplier.get();
                });
        when(httpRequest.getRemoteAddr()).thenReturn("127.0.0.1");

        CreatePaymentUrlRequest req = new CreatePaymentUrlRequest(
                10L, List.of(1L), "Khach A", "a@example.com", "0900000000",
                "tok1", null, "VNPAY", null, List.of()
        );

        UserPrincipal principal = UserPrincipal.builder().id(5L).build();
        ResponseEntity<ApiResponse<PaymentUrlResponse>> res = controller.createPaymentUrl(req, "idem-key-1", principal, httpRequest);

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(res.getBody()).isNotNull();
        assertThat(res.getBody().data().orderCode()).isEqualTo("CNM-20261110-001");
    }

    @Test
    @DisplayName("GET /verify-callback returns 200 OK with Callback Result")
    void testVerifyCallback() {
        PaymentCallbackResultDTO mockResult = new PaymentCallbackResultDTO(
                "CNM-20261110-002", true, "TXN123", "VNPAY", 100000, "Thanh toan thanh cong", null);
        when(paymentGatewayService.processVnPayCallback(any())).thenReturn(mockResult);

        ResponseEntity<ApiResponse<PaymentCallbackResultDTO>> res =
                controller.verifyCallback(Map.of("vnp_TxnRef", "CNM-20261110-002"));

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(res.getBody().data().success()).isTrue();
    }

    @Test
    @DisplayName("POST /mock-complete delegates to payment gateway service")
    void testMockComplete() {
        PaymentCallbackResultDTO mockResult = new PaymentCallbackResultDTO(
                "CNM-MOCK-1", true, "MOCK-1", "MOCK_FALLBACK", 120000, "Mock thanh cong", null);
        when(paymentGatewayService.processMockPayment(any())).thenReturn(mockResult);

        MockPaymentCompleteRequest req = new MockPaymentCompleteRequest("CNM-MOCK-1", true);
        ResponseEntity<ApiResponse<PaymentCallbackResultDTO>> res = controller.mockComplete(req);

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(res.getBody().data().success()).isTrue();
    }
}

