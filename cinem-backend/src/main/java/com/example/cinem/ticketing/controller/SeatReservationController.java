package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.ticketing.dto.ShowtimeSeatMapResponse;
import com.example.cinem.ticketing.service.SeatReservationService;
import lombok.RequiredArgsConstructor;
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
        return ResponseEntity.ok(ApiResponse.ok("Lấy sơ đồ ma trận ghế thành công.", response));
    }
}
