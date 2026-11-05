package com.example.cinem.ticketing.service;

import com.example.cinem.ticketing.dto.ShowtimeSeatMapResponse;

public interface SeatReservationService {
    ShowtimeSeatMapResponse getSeatMap(Long showtimeId);
    ShowtimeSeatMapResponse getSeatMap(Long showtimeId, String clientToken);
}
