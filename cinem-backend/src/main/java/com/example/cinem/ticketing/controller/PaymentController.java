package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.ticketing.dto.*;
import com.example.cinem.ticketing.service.PaymentGatewayService;
import com.example.cinem.ticketing.service.PaymentIdempotencyService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/v1/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentGatewayService paymentGatewayService;
    private final PaymentIdempotencyService paymentIdempotencyService;

    @PostMapping("/create-url")
    public ResponseEntity<ApiResponse<PaymentUrlResponse>> createPaymentUrl(
            @Valid @RequestBody CreatePaymentUrlRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest httpRequest) {

        Long userId = (principal != null) ? principal.getId() : null;

        // Fallback client IP from servlet request if not supplied in request body
        String clientIp = request.clientIp();
        if (clientIp == null || clientIp.isBlank()) {
            clientIp = httpRequest.getHeader("X-Forwarded-For");
            if (clientIp == null || clientIp.isBlank() || "unknown".equalsIgnoreCase(clientIp)) {
                clientIp = httpRequest.getRemoteAddr();
            } else if (clientIp.contains(",")) {
                clientIp = clientIp.split(",")[0].trim();
            }
        }

        CreatePaymentUrlRequest finalRequest = new CreatePaymentUrlRequest(
                request.showtimeId(),
                request.seatIds(),
                request.guestName(),
                request.guestEmail(),
                request.guestPhone(),
                request.clientToken(),
                request.couponCode(),
                request.paymentMethod(),
                clientIp,
                request.fnbItems()
        );

        PaymentUrlResponse response = paymentIdempotencyService.executeIdempotent(
                idempotencyKey,
                userId,
                finalRequest,
                () -> paymentGatewayService.createPaymentUrl(finalRequest, userId)
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Khởi tạo đường dẫn thanh toán thành công.", response));
    }

    @GetMapping("/verify-callback")
    public ResponseEntity<ApiResponse<PaymentCallbackResultDTO>> verifyCallback(
            @RequestParam Map<String, String> queryParams) {
        PaymentCallbackResultDTO result = paymentGatewayService.processVnPayCallback(queryParams);
        if (result.success()) {
            return ResponseEntity.ok(ApiResponse.ok("Xác thực thanh toán thành công.", result));
        } else {
            return ResponseEntity.ok(ApiResponse.ok(result.message(), result));
        }
    }

    @PostMapping("/mock-complete")
    public ResponseEntity<ApiResponse<PaymentCallbackResultDTO>> mockComplete(
            @Valid @RequestBody MockPaymentCompleteRequest request) {
        PaymentCallbackResultDTO result = paymentGatewayService.processMockPayment(request);
        return ResponseEntity.ok(ApiResponse.ok(result.message(), result));
    }

    @RequestMapping(value = "/vnpay-ipn", method = {RequestMethod.GET, RequestMethod.POST})
    public ResponseEntity<Map<String, String>> vnpayIpn(
            @RequestParam Map<String, String> queryParams) {
        Map<String, String> response = paymentGatewayService.processVnPayIpn(queryParams);
        return ResponseEntity.ok(response);
    }
}

