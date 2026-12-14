package com.example.cinem.ticketing.controller;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;
import com.example.cinem.ticketing.dto.MyBookingOrderSummaryDTO;
import com.example.cinem.ticketing.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<BookingOrderResponse>> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = (principal != null) ? principal.getId() : null;
        BookingOrderResponse response = bookingService.createBooking(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đặt vé và thanh toán thành công.", response));
    }

    @GetMapping("/my-orders")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<PageResponse<MyBookingOrderSummaryDTO>>> getMyOrders(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int limit,
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal UserPrincipal principal) {
        PageResponse<MyBookingOrderSummaryDTO> response = bookingService.getMyOrders(
                principal.getId(), status, page, limit);
        return ResponseEntity.ok(ApiResponse.ok("Lấy lịch sử mua vé thành công.", response));
    }

    @GetMapping("/{orderCode}")
    public ResponseEntity<ApiResponse<BookingOrderResponse>> getBooking(
            @PathVariable String orderCode,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String phone,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long currentUserId = (principal != null) ? principal.getId() : null;
        String currentRole = (principal != null && principal.getRole() != null) ? principal.getRole().name() : null;
        BookingOrderResponse response = bookingService.getBookingByOrderCodeAuthorized(
                orderCode, currentUserId, currentRole, email, phone);
        return ResponseEntity.ok(ApiResponse.ok("Lấy chi tiết đơn đặt vé thành công.", response));
    }
}
