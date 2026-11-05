package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;
import com.example.cinem.ticketing.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<ApiResponse<BookingOrderResponse>> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = (principal != null) ? principal.getId() : null;
        BookingOrderResponse response = bookingService.createBooking(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đặt vé và thanh toán thành công.", response));
    }

    @GetMapping("/{orderCode}")
    public ResponseEntity<ApiResponse<BookingOrderResponse>> getBooking(
            @PathVariable String orderCode) {
        BookingOrderResponse response = bookingService.getBookingByOrderCode(orderCode);
        return ResponseEntity.ok(ApiResponse.ok("Lấy chi tiết đơn đặt vé thành công.", response));
    }
}

