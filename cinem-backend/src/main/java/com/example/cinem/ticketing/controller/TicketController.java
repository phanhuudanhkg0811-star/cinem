package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.ticketing.dto.TicketDetailResponseDTO;
import com.example.cinem.ticketing.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/v1/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final BookingService bookingService;

    @GetMapping("/{ticketUuid}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<TicketDetailResponseDTO>> getTicketDetail(
            @PathVariable UUID ticketUuid,
            @AuthenticationPrincipal UserPrincipal principal) {
        String role = (principal != null && principal.getRole() != null) ? principal.getRole().name() : null;
        Long userId = (principal != null) ? principal.getId() : null;

        TicketDetailResponseDTO response = bookingService.getTicketDetail(ticketUuid, userId, role);
        return ResponseEntity.ok(ApiResponse.ok("Lấy chi tiết vé thành công.", response));
    }
}
