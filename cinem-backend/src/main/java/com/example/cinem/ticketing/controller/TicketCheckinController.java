package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthStaff;
import com.example.cinem.ticketing.dto.CheckinRequest;
import com.example.cinem.ticketing.dto.CheckinResultDTO;
import com.example.cinem.ticketing.dto.ManualCheckinRequest;
import com.example.cinem.ticketing.service.TicketCheckinService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * UC15 staff gate endpoints. Denied admissions are normal business results and come back
 * as HTTP 200 with {@code admitted=false}; only auth and malformed bodies produce errors.
 */
@RestController
@RequestMapping("/v1/tickets")
@RequiredArgsConstructor
public class TicketCheckinController {

    private final TicketCheckinService checkinService;

    @PostMapping("/checkin")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<CheckinResultDTO>> checkIn(
            @Valid @RequestBody CheckinRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        CheckinResultDTO result = checkinService.checkInByQr(request.qrPayload(), request.gateId(), principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(result.message(), result));
    }

    @PostMapping("/manual-checkin")
    @PreAuthStaff
    public ResponseEntity<ApiResponse<CheckinResultDTO>> manualCheckIn(
            @Valid @RequestBody ManualCheckinRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        CheckinResultDTO result = checkinService.checkInByCode(request.ticketCode(), request.gateId(), principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(result.message(), result));
    }
}
