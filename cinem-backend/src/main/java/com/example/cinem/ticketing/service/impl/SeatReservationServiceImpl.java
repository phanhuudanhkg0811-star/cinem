package com.example.cinem.ticketing.service.impl;

import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.ticketing.dto.SeatDTO;
import com.example.cinem.ticketing.dto.ShowtimeSeatMapResponse;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.SeatLockService;
import com.example.cinem.ticketing.service.SeatReservationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class SeatReservationServiceImpl implements SeatReservationService {

    private final ShowtimeRepository showtimeRepository;
    private final PhysicalSeatRepository physicalSeatRepository;
    private final TicketRepository ticketRepository;
    private final SeatLockService seatLockService;

    @Override
    @Transactional(readOnly = true)
    public ShowtimeSeatMapResponse getSeatMap(Long showtimeId) {
        return getSeatMap(showtimeId, null);
    }

    @Override
    @Transactional(readOnly = true)
    public ShowtimeSeatMapResponse getSeatMap(Long showtimeId, String clientToken) {
        Showtime showtime = showtimeRepository.findByIdWithDetails(showtimeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu #" + showtimeId));

        ScreeningRoom room = showtime.getRoom();
        List<PhysicalSeat> physicalSeats = physicalSeatRepository
                .findByRoomIdAndIsActiveTrueOrderBySeatRowAscSeatColumnAsc(room.getId());

        // Vé đã phát hành chính thức trong PostgreSQL
        Set<Long> bookedSeatIds = ticketRepository.findBookedSeatIdsByShowtimeId(showtimeId);

        // Ghế đang bị giữ tạm thời trong Redis
        Map<Long, String> activeLocks = seatLockService.getActiveLocks(showtimeId);

        int basePrice = showtime.getBasePrice() != null ? showtime.getBasePrice() : 90000;
        int roomSurcharge = calculateRoomSurcharge(room.getRoomType());

        List<SeatDTO> seatDTOs = new ArrayList<>();
        int availableCount = 0;
        int bookedCount = 0;

        for (PhysicalSeat seat : physicalSeats) {
            boolean isBooked = bookedSeatIds.contains(seat.getId());
            boolean isBlocked = "BLOCKED".equalsIgnoreCase(seat.getSeatType());
            String lockHolder = activeLocks.get(seat.getId());

            String status;
            if (isBooked) {
                status = "BOOKED";
                bookedCount++;
            } else if (isBlocked) {
                status = "BLOCKED";
            } else if (lockHolder != null) {
                if (clientToken != null && clientToken.equals(lockHolder)) {
                    status = "SELECTED"; // Do chính client này đang giữ
                } else {
                    status = "HELD"; // Đang bị khách hàng khác giữ
                }
            } else {
                status = "AVAILABLE";
                availableCount++;
            }

            int seatSurcharge = calculateSeatSurcharge(seat.getSeatType());
            int finalPrice = basePrice + seatSurcharge + roomSurcharge;

            seatDTOs.add(new SeatDTO(
                    seat.getId(),
                    seat.getSeatRow(),
                    seat.getSeatColumn(),
                    seat.getSeatCode(),
                    seat.getSeatType(),
                    finalPrice,
                    status
            ));
        }

        return new ShowtimeSeatMapResponse(
                showtime.getId(),
                showtime.getMovie().getId(),
                showtime.getMovie().getTitle(),
                showtime.getMovie().getPosterUrl(),
                showtime.getMovie().getAgeRating(),
                showtime.getMovie().getDurationMinutes(),
                room.getId(),
                room.getName(),
                room.getRoomType(),
                basePrice,
                showtime.getStartTime(),
                showtime.getEndTime(),
                physicalSeats.size(),
                availableCount,
                bookedCount,
                seatDTOs
        );
    }

    private int calculateRoomSurcharge(String roomType) {
        if (roomType == null) return 0;
        return switch (roomType.toUpperCase()) {
            case "ROOM_IMAX" -> 30000;
            case "ROOM_3D" -> 15000;
            default -> 0;
        };
    }

    private int calculateSeatSurcharge(String seatType) {
        if (seatType == null) return 0;
        return switch (seatType.toUpperCase()) {
            case "VIP" -> 20000;
            case "SWEETBOX" -> 35000;
            default -> 0;
        };
    }
}
