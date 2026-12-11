package com.example.cinem.ticketing.service;

import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.ticketing.dto.*;
import com.example.cinem.ticketing.service.impl.PaymentGatewayServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentGatewayServiceTest {

    @Mock
    private BookingService bookingService;

    private PaymentGatewayServiceImpl paymentGatewayService;
    private final String secretKey = "XNBCJFAKAZQSGGTARKLGKVNPAYSECRET";

    @BeforeEach
    void setUp() {
        paymentGatewayService = new PaymentGatewayServiceImpl(bookingService);
        ReflectionTestUtils.setField(paymentGatewayService, "vnpTmnCode", "CGXZLS0Z");
        ReflectionTestUtils.setField(paymentGatewayService, "vnpHashSecret", secretKey);
        ReflectionTestUtils.setField(paymentGatewayService, "vnpPayUrl", "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html");
        ReflectionTestUtils.setField(paymentGatewayService, "vnpReturnUrl", "http://localhost:5173/payment/callback");
    }

    private BookingOrderResponse createMockBookingResponse(String orderCode, int totalAmount, String status) {
        return new BookingOrderResponse(
                1L,
                orderCode,
                10L,
                "Dune 2",
                "https://example.com/poster.jpg",
                "Room 1",
                "IMAX",
                Instant.now().toString(),
                totalAmount,
                0,
                0,
                totalAmount,
                status,
                "Nguyen Van A",
                "a@example.com",
                "0901234567",
                "VNPAY",
                List.of(),
                List.of(),
                Instant.now()
        );
    }

    @Test
    @DisplayName("createPaymentUrl with VNPAY returns signed sandbox URL")
    void testCreatePaymentUrlVnPay() {
        BookingOrderResponse pending = createMockBookingResponse("CNM-20261110-TEST0001", 150000, "PENDING_PAYMENT");
        when(bookingService.initiatePendingBooking(any(), any())).thenReturn(pending);

        CreatePaymentUrlRequest request = new CreatePaymentUrlRequest(
                10L, List.of(1L, 2L), "Nguyen Van A", "a@example.com", "0901234567",
                "token123", null, "VNPAY", "127.0.0.1", List.of()
        );

        PaymentUrlResponse response = paymentGatewayService.createPaymentUrl(request, 1L);

        assertThat(response).isNotNull();
        assertThat(response.orderCode()).isEqualTo("CNM-20261110-TEST0001");
        assertThat(response.amount()).isEqualTo(150000);
        assertThat(response.paymentUrl()).startsWith("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?");
        assertThat(response.paymentUrl()).contains("vnp_SecureHash=");
        assertThat(response.paymentUrl()).contains("vnp_TxnRef=CNM-20261110-TEST0001");
    }

    @Test
    @DisplayName("createPaymentUrl with MOCK_FALLBACK returns mock-checkout URL")
    void testCreatePaymentUrlMockFallback() {
        BookingOrderResponse pending = createMockBookingResponse("CNM-20261110-MOCK0001", 200000, "PENDING_PAYMENT");
        when(bookingService.initiatePendingBooking(any(), any())).thenReturn(pending);

        CreatePaymentUrlRequest request = new CreatePaymentUrlRequest(
                10L, List.of(1L), "Nguyen Van A", "a@example.com", "0901234567",
                "token123", null, "MOCK_FALLBACK", "127.0.0.1", List.of()
        );

        PaymentUrlResponse response = paymentGatewayService.createPaymentUrl(request, 1L);

        assertThat(response.paymentUrl()).isEqualTo("/payment/mock-checkout?orderCode=CNM-20261110-MOCK0001&amount=200000&channel=MOCK_FALLBACK");
    }

    @Test
    @DisplayName("processVnPayCallback with 00 and valid hash completes booking successfully")
    void testProcessVnPayCallbackSuccess() {
        String orderCode = "CNM-20261110-TEST0002";
        BookingOrderResponse pendingBooking = createMockBookingResponse(orderCode, 180000, "PENDING_PAYMENT");
        BookingOrderResponse paidBooking = createMockBookingResponse(orderCode, 180000, "PAID");
        when(bookingService.getBookingByOrderCode(orderCode)).thenReturn(pendingBooking);
        when(bookingService.completePaidBooking(eq(orderCode), any(), eq("VNPAY"), any())).thenReturn(paidBooking);

        Map<String, String> params = new HashMap<>();
        params.put("vnp_Amount", "18000000");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_TransactionNo", "14567890");
        params.put("vnp_TxnRef", orderCode);

        String hashData = VnPayCryptoUtils.buildHashData(params);
        String secureHash = VnPayCryptoUtils.hmacSHA512(secretKey, hashData);
        params.put("vnp_SecureHash", secureHash);

        PaymentCallbackResultDTO result = paymentGatewayService.processVnPayCallback(params);

        assertThat(result.success()).isTrue();
        assertThat(result.orderCode()).isEqualTo(orderCode);
        assertThat(result.booking()).isNotNull();
        assertThat(result.booking().status()).isEqualTo("PAID");
        verify(bookingService).completePaidBooking(eq(orderCode), eq("14567890"), eq("VNPAY"), any());
    }

    @Test
    @DisplayName("processVnPayCallback with 24 marks payment failed")
    void testProcessVnPayCallbackCancelled() {
        String orderCode = "CNM-20261110-TEST0003";
        when(bookingService.getBookingByOrderCode(orderCode))
                .thenReturn(createMockBookingResponse(orderCode, 180000, "PENDING_PAYMENT"));

        Map<String, String> params = new HashMap<>();
        params.put("vnp_Amount", "18000000");
        params.put("vnp_ResponseCode", "24");
        params.put("vnp_TransactionNo", "14567891");
        params.put("vnp_TxnRef", orderCode);

        String hashData = VnPayCryptoUtils.buildHashData(params);
        String secureHash = VnPayCryptoUtils.hmacSHA512(secretKey, hashData);
        params.put("vnp_SecureHash", secureHash);

        PaymentCallbackResultDTO result = paymentGatewayService.processVnPayCallback(params);

        assertThat(result.success()).isFalse();
        assertThat(result.orderCode()).isEqualTo(orderCode);
        assertThat(result.message()).contains("hủy giao dịch");
        verify(bookingService).markPaymentFailed(eq(orderCode), anyString(), eq("14567891"), eq("VNPAY"), any());
    }

    @Test
    @DisplayName("processVnPayCallback with tampered hash rejects as invalid checksum")
    void testProcessVnPayCallbackTamperedHash() {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_Amount", "18000000");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_TxnRef", "CNM-20261110-TAMPER");
        params.put("vnp_SecureHash", "invalid_fake_hash_value");

        PaymentCallbackResultDTO result = paymentGatewayService.processVnPayCallback(params);

        assertThat(result.success()).isFalse();
        assertThat(result.message()).contains("Chữ ký số không hợp lệ");
        verify(bookingService, never()).completePaidBooking(any(), any(), any(), any());
    }

    @Test
    @DisplayName("processMockPayment completes or cancels booking properly")
    void testProcessMockPayment() {
        BookingOrderResponse paid = createMockBookingResponse("CNM-MOCK-1", 100000, "PAID");
        when(bookingService.completePaidBooking(eq("CNM-MOCK-1"), any(), eq("MOCK_FALLBACK"), any()))
                .thenReturn(paid);

        MockPaymentCompleteRequest reqSuccess = new MockPaymentCompleteRequest("CNM-MOCK-1", true);
        PaymentCallbackResultDTO resSuccess = paymentGatewayService.processMockPayment(reqSuccess);
        assertThat(resSuccess.success()).isTrue();

        MockPaymentCompleteRequest reqFail = new MockPaymentCompleteRequest("CNM-MOCK-2", false);
        PaymentCallbackResultDTO resFail = paymentGatewayService.processMockPayment(reqFail);
        assertThat(resFail.success()).isFalse();
        verify(bookingService).markPaymentFailed(eq("CNM-MOCK-2"), anyString(), any(), eq("MOCK_FALLBACK"), any());
    }

    @Test
    @DisplayName("Plan 03: processVnPayIpn returns 01 when order not found, 02 when already confirmed, 04 on amount mismatch, 00 on success")
    void testProcessVnPayIpnStandardResponseCodes() {
        // 01: Order not found
        Map<String, String> notFoundParams = signedVnPayParams("CNM-MISSING", "18000000", "00");
        when(bookingService.getBookingByOrderCode("CNM-MISSING"))
                .thenThrow(new ResourceNotFoundException("Not found"));
        assertThat(paymentGatewayService.processVnPayIpn(notFoundParams)).containsEntry("RspCode", "01");

        // 04: Invalid Amount
        Map<String, String> wrongAmtParams = signedVnPayParams("CNM-WRONG-AMT", "99900000", "00");
        when(bookingService.getBookingByOrderCode("CNM-WRONG-AMT"))
                .thenReturn(createMockBookingResponse("CNM-WRONG-AMT", 180000, "PENDING_PAYMENT"));
        assertThat(paymentGatewayService.processVnPayIpn(wrongAmtParams)).containsEntry("RspCode", "04");
        verify(bookingService, never()).completePaidBooking(eq("CNM-WRONG-AMT"), any(), any(), any());

        // 02: Order already confirmed
        Map<String, String> alreadyPaidParams = signedVnPayParams("CNM-ALREADY-PAID", "18000000", "00");
        when(bookingService.getBookingByOrderCode("CNM-ALREADY-PAID"))
                .thenReturn(createMockBookingResponse("CNM-ALREADY-PAID", 180000, "PAID"));
        assertThat(paymentGatewayService.processVnPayIpn(alreadyPaidParams)).containsEntry("RspCode", "02");
        verify(bookingService, never()).completePaidBooking(eq("CNM-ALREADY-PAID"), any(), any(), any());

        // 00: Confirm Success
        Map<String, String> okParams = signedVnPayParams("CNM-IPN-OK", "18000000", "00");
        when(bookingService.getBookingByOrderCode("CNM-IPN-OK"))
                .thenReturn(createMockBookingResponse("CNM-IPN-OK", 180000, "PENDING_PAYMENT"));
        when(bookingService.completePaidBooking(eq("CNM-IPN-OK"), any(), eq("VNPAY"), any()))
                .thenReturn(createMockBookingResponse("CNM-IPN-OK", 180000, "PAID"));
        assertThat(paymentGatewayService.processVnPayIpn(okParams)).containsEntry("RspCode", "00");
        verify(bookingService).completePaidBooking(eq("CNM-IPN-OK"), any(), eq("VNPAY"), any());
    }

    private Map<String, String> signedVnPayParams(String orderCode, String amountVnp, String responseCode) {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_Amount", amountVnp);
        params.put("vnp_ResponseCode", responseCode);
        params.put("vnp_TransactionNo", "14567899");
        params.put("vnp_TxnRef", orderCode);
        String hashData = VnPayCryptoUtils.buildHashData(params);
        params.put("vnp_SecureHash", VnPayCryptoUtils.hmacSHA512(secretKey, hashData));
        return params;
    }
}
