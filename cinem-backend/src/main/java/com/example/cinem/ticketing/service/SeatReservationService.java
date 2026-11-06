package com.example.cinem.ticketing.service;

import com.example.cinem.ticketing.dto.AutoAllocateSeatsRequest;
import com.example.cinem.ticketing.dto.AutoAllocateSeatsResponse;
import com.example.cinem.ticketing.dto.ShowtimeSeatMapResponse;

public interface SeatReservationService {
    ShowtimeSeatMapResponse getSeatMap(Long showtimeId);
    ShowtimeSeatMapResponse getSeatMap(Long showtimeId, String clientToken);

    /**
     * Tự động tìm và phân bổ cụm ghế liền kề tối ưu cho vé nhóm (UC08).
     */
    AutoAllocateSeatsResponse autoAllocateSeats(Long showtimeId, AutoAllocateSeatsRequest request);
}
