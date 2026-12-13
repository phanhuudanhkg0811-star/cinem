package com.example.cinem.ticketing.service;

import com.example.cinem.ticketing.dto.LockSeatsRequest;
import com.example.cinem.ticketing.dto.SeatLockResponse;
import com.example.cinem.ticketing.dto.UnlockSeatsRequest;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public interface SeatLockService {

    /**
     * Khóa giữ một hoặc nhiều ghế trong 5 phút (300 giây) bằng Redis.
     */
    SeatLockResponse lockSeats(Long showtimeId, LockSeatsRequest request);

    /**
     * Mở khóa các ghế cụ thể hoặc tất cả ghế do clientToken nắm giữ.
     */
    void unlockSeats(Long showtimeId, UnlockSeatsRequest request);

    /**
     * Lấy danh sách ánh xạ các seatId đang bị khóa và clientToken sở hữu chúng cho suất chiếu.
     */
    Map<Long, String> getActiveLocks(Long showtimeId);

    /** Earliest active expiry, only if every requested seat is still held by this client. */
    Instant getOwnedLockExpiry(Long showtimeId, List<Long> seatIds, String clientToken);

    /**
     * Thu hồi lock sau khi đã phát hành vé thành công trong cơ sở dữ liệu.
     */
    void releaseLocksForBooking(Long showtimeId, List<Long> seatIds);
}

