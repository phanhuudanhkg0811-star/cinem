package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.ticketing.dto.ShowtimeSeatMapResponse;
import com.example.cinem.ticketing.service.SeatReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/showtimes")
@RequiredArgsConstructor
public class SeatReservationController {

    private final SeatReservationService seatReservationService;

    @GetMapping("/{showtimeId}/seats")
    public ResponseEntity<ApiResponse<ShowtimeSeatMapResponse>> getSeatMap(@PathVariable Long showtimeId) {
        ShowtimeSeatMapResponse response = seatReservationService.getSeatMap(showtimeId);
        return ResponseEntity.ok(ApiResponse.ok("Lấy sơ đồ ma trận ghế thành công.", response));
    }
}
