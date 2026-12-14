package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.ticketing.dto.AutoAllocateSeatsRequest;
import com.example.cinem.ticketing.dto.AutoAllocateSeatsResponse;
import com.example.cinem.ticketing.dto.ShowtimeSeatMapResponse;
import com.example.cinem.ticketing.service.SeatReservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/showtimes")
@RequiredArgsConstructor
public class SeatReservationController {

    private final SeatReservationService seatReservationService;

    @GetMapping("/{showtimeId}/seats")
    public ResponseEntity<ApiResponse<ShowtimeSeatMapResponse>> getSeatMap(
            @PathVariable Long showtimeId,
            @RequestParam(required = false) String clientToken
    ) {
        ShowtimeSeatMapResponse response = seatReservationService.getSeatMap(showtimeId, clientToken);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok("Lấy sơ đồ ma trận ghế thành công.", response));
    }

    @PostMapping("/{showtimeId}/seats/auto-allocate")
    public ResponseEntity<ApiResponse<AutoAllocateSeatsResponse>> autoAllocateSeats(
            @PathVariable Long showtimeId,
            @Valid @RequestBody AutoAllocateSeatsRequest request
    ) {
        AutoAllocateSeatsResponse response = seatReservationService.autoAllocateSeats(showtimeId, request);
        return ResponseEntity.ok(ApiResponse.ok("Phân bổ cụm ghế nhóm tự động thành công.", response));
    }
}
