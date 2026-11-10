package com.example.cinem.pos.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.pos.dto.*;
import com.example.cinem.pos.service.FnbService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/fnb")
@RequiredArgsConstructor
public class FnbController {

    private final FnbService fnbService;

    @GetMapping("/items")
    public ResponseEntity<ApiResponse<List<FnbItemResponse>>> getItems() {
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách bắp nước thành công.", fnbService.getAvailableItems()));
    }

    @GetMapping("/coupons")
    public ResponseEntity<ApiResponse<List<CouponResponse>>> getCoupons(
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = (principal != null) ? principal.getId() : null;
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách mã giảm giá thành công.", fnbService.getAvailableCoupons(userId)));
    }

    @PostMapping("/coupons/validate")
    public ResponseEntity<ApiResponse<ApplyCouponResponse>> validateCoupon(
            @Valid @RequestBody ApplyCouponRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Mã giảm giá hợp lệ.", fnbService.validateCoupon(request)));
    }

    @PostMapping("/orders")
    public ResponseEntity<ApiResponse<FnbOrderResponse>> createOrder(
            @Valid @RequestBody CreateFnbOrderRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = (principal != null) ? principal.getId() : null;
        FnbOrderResponse response = fnbService.createFnbOrder(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo đơn hàng bắp nước thành công.", response));
    }

    @GetMapping("/orders/{receiptCode}")
    public ResponseEntity<ApiResponse<FnbOrderResponse>> getOrder(
            @PathVariable String receiptCode) {
        return ResponseEntity.ok(ApiResponse.ok("Lấy chi tiết đơn bắp nước thành công.", fnbService.getOrderByCode(receiptCode)));
    }

    @GetMapping("/my-orders")
    public ResponseEntity<ApiResponse<List<FnbOrderResponse>>> getMyOrders(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String status) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.error("Vui lòng đăng nhập để xem lịch sử đơn hàng bắp nước"));
        }
        return ResponseEntity.ok(ApiResponse.ok("Lấy lịch sử đơn bắp nước thành công.", fnbService.getMyOrders(principal.getId(), status)));
    }

    @GetMapping("/lookup")
    public ResponseEntity<ApiResponse<FnbOrderResponse>> lookupGuestOrder(
            @RequestParam String code,
            @RequestParam String email) {
        return ResponseEntity.ok(ApiResponse.ok("Tra cứu đơn hàng bắp nước thành công.", fnbService.lookupGuestOrder(code, email)));
    }

    @PutMapping("/orders/{receiptCode}/fulfill")
    public ResponseEntity<ApiResponse<FnbOrderResponse>> fulfillOrder(
            @PathVariable String receiptCode,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long staffId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(ApiResponse.ok("Xác nhận trả món thành công.", fnbService.fulfillOrder(receiptCode, staffId)));
    }
}

