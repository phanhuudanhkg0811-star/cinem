package com.example.cinem.ticketing.service.impl;

import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.revenue.service.PriceQuote;
import com.example.cinem.revenue.service.PricingCalculationService;
import com.example.cinem.ticketing.dto.*;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.ContiguousSeatAllocator;
import com.example.cinem.ticketing.service.SeatLockService;
import com.example.cinem.ticketing.service.SeatReservationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SeatReservationServiceImpl implements SeatReservationService {

    private final ShowtimeRepository showtimeRepository;
    private final PhysicalSeatRepository physicalSeatRepository;
    private final TicketRepository ticketRepository;
    private final SeatLockService seatLockService;
    private final PricingCalculationService pricingCalculationService;
    private final ContiguousSeatAllocator contiguousSeatAllocator;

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
        Map<String, PriceQuote> quotes = pricingCalculationService.quoteSeatTypes(
                room.getRoomType(),
                basePrice,
                showtime.getStartTime(),
                physicalSeats.stream().map(PhysicalSeat::getSeatType).distinct().collect(Collectors.toList()),
                null);

        List<SeatDTO> seatDTOs = new ArrayList<>();
        List<Long> ownedSeatIds = new ArrayList<>();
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
                    ownedSeatIds.add(seat.getId());
                } else {
                    status = "HELD"; // Đang bị khách hàng khác giữ
                }
            } else {
                status = "AVAILABLE";
                availableCount++;
            }

            int finalPrice = quotes.get(seat.getSeatType().toUpperCase(Locale.ROOT)).finalPrice();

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
                ownedSeatIds.isEmpty() ? null : seatLockService.getOwnedLockExpiry(showtimeId, ownedSeatIds, clientToken),
                seatDTOs
        );
    }

    @Override
    @Transactional
    public AutoAllocateSeatsResponse autoAllocateSeats(Long showtimeId, AutoAllocateSeatsRequest request) {
        Showtime showtime = showtimeRepository.findByIdWithDetails(showtimeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu #" + showtimeId));

        ScreeningRoom room = showtime.getRoom();
        List<PhysicalSeat> physicalSeats = physicalSeatRepository
                .findByRoomIdAndIsActiveTrueOrderBySeatRowAscSeatColumnAsc(room.getId());

        Set<Long> bookedSeatIds = ticketRepository.findBookedSeatIdsByShowtimeId(showtimeId);
        Map<Long, String> activeLocks = seatLockService.getActiveLocks(showtimeId);

        Optional<List<PhysicalSeat>> bestClusterOpt = contiguousSeatAllocator.findBestCluster(
                physicalSeats,
                bookedSeatIds,
                activeLocks,
                request.clientToken(),
                request.groupSize(),
                request.preferredSeatType()
        );

        if (bestClusterOpt.isEmpty()) {
            throw new ResourceNotFoundException(
                    "Không tìm thấy cụm " + request.groupSize() + " ghế liền kề khả dụng trong cùng một hàng. " +
                    "Vui lòng giảm số lượng ghế hoặc chọn suất chiếu khác."
            );
        }

        List<PhysicalSeat> allocated = bestClusterOpt.get();
        String rowLabel = allocated.get(0).getSeatRow();

        int basePrice = showtime.getBasePrice() != null ? showtime.getBasePrice() : 90000;
        Map<String, PriceQuote> quotes = pricingCalculationService.quoteSeatTypes(
                room.getRoomType(),
                basePrice,
                showtime.getStartTime(),
                allocated.stream().map(PhysicalSeat::getSeatType).distinct().collect(Collectors.toList()),
                null
        );

        int totalPrice = 0;
        List<SeatDTO> seatDTOs = new ArrayList<>();
        List<Long> seatIds = new ArrayList<>();

        for (PhysicalSeat seat : allocated) {
            seatIds.add(seat.getId());
            int finalPrice = quotes.get(seat.getSeatType().toUpperCase(Locale.ROOT)).finalPrice();
            totalPrice += finalPrice;
            seatDTOs.add(new SeatDTO(
                    seat.getId(),
                    seat.getSeatRow(),
                    seat.getSeatColumn(),
                    seat.getSeatCode(),
                    seat.getSeatType(),
                    finalPrice,
                    "SELECTED"
            ));
        }

        boolean isLocked = false;
        Instant lockExpiresAt = null;
        Long remainingSeconds = null;

        // Auto-lock in Redis if requested
        if (request.shouldAutoLock() && request.clientToken() != null && !request.clientToken().isBlank()) {
            SeatLockResponse lockRes = seatLockService.lockSeats(
                    showtimeId,
                    new LockSeatsRequest(seatIds, request.clientToken())
            );
            isLocked = true;
            lockExpiresAt = lockRes.expiresAt();
            remainingSeconds = lockRes.remainingSeconds();
        }

        String codes = allocated.stream().map(PhysicalSeat::getSeatCode).collect(Collectors.joining(", "));
        String message = String.format("Đã tìm thấy %d ghế liền kề xuất sắc tại hàng %s (%s).",
                request.groupSize(), rowLabel, codes);

        log.info("Auto-allocated {} seats for showtimeId={}, row={}, codes={}, autoLocked={}",
                request.groupSize(), showtimeId, rowLabel, codes, isLocked);

        return new AutoAllocateSeatsResponse(
                showtimeId,
                request.groupSize(),
                rowLabel,
                seatDTOs,
                totalPrice,
                isLocked,
                lockExpiresAt,
                remainingSeconds,
                message
        );
    }
}
