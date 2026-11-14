package com.example.cinem.pos.controller;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthStaff;
import com.example.cinem.pos.dto.FnbLookupRequest;
import com.example.cinem.pos.dto.FnbPickupDTO;
import com.example.cinem.pos.service.StaffFnbService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

/** UC16 staff F&B handover endpoints. */
@RestController
@RequestMapping("/v1/staff/fnb")
@RequiredArgsConstructor
public class StaffFnbController {

    private final StaffFnbService staffFnbService;

    @PostMapping("/lookup")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<FnbPickupDTO>> lookup(@Valid @RequestBody FnbLookupRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Tra cứu đơn bắp nước thành công.", staffFnbService.lookup(request)));
    }

    @PostMapping("/orders/{receiptCode}/fulfill")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<FnbPickupDTO>> fulfill(
            @PathVariable String receiptCode,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok("Xác nhận giao bắp nước thành công.",
                staffFnbService.fulfill(receiptCode, principal.getId())));
    }

    @GetMapping("/orders")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<PageResponse<FnbPickupDTO>>> listOrders(
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(ApiResponse.ok("Lấy lịch sử giao bắp nước thành công.",
                staffFnbService.listOrders(status, from, to, q, page, limit)));
    }
}
