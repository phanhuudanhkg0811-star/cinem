package com.example.cinem.ticketing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.ticketing.dto.LockSeatsRequest;
import com.example.cinem.ticketing.dto.SeatLockResponse;
import com.example.cinem.ticketing.dto.UnlockSeatsRequest;
import com.example.cinem.ticketing.service.SeatLockService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/showtimes")
@RequiredArgsConstructor
public class SeatLockController {

    private final SeatLockService seatLockService;

    @PostMapping("/{showtimeId}/seats/lock")
    public ResponseEntity<ApiResponse<SeatLockResponse>> lockSeats(
            @PathVariable Long showtimeId,
            @Valid @RequestBody LockSeatsRequest request
    ) {
        SeatLockResponse response = seatLockService.lockSeats(showtimeId, request);
        return ResponseEntity.ok(ApiResponse.ok("Khóa giữ ghế thành công trong 5 phút.", response));
    }

    @DeleteMapping("/{showtimeId}/seats/lock")
    public ResponseEntity<ApiResponse<Void>> unlockSeats(
            @PathVariable Long showtimeId,
            @Valid @RequestBody UnlockSeatsRequest request
    ) {
        seatLockService.unlockSeats(showtimeId, request);
        return ResponseEntity.ok(ApiResponse.ok("Mở khóa ghế thành công.", null));
    }
}

