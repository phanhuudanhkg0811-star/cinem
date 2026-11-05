package com.example.cinem.ticketing.service.impl;

import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.ticketing.dto.LockSeatsRequest;
import com.example.cinem.ticketing.dto.SeatLockResponse;
import com.example.cinem.ticketing.dto.UnlockSeatsRequest;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.SeatLockService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class SeatLockServiceImpl implements SeatLockService {

    private final StringRedisTemplate stringRedisTemplate;
    private final ShowtimeRepository showtimeRepository;
    private final PhysicalSeatRepository physicalSeatRepository;
    private final TicketRepository ticketRepository;

    private static final long LOCK_TTL_SECONDS = 300; // 5 phút giữ chỗ
    private static final String LOCK_KEY_PREFIX = "cinem:lock:";
    private static final String ZSET_KEY_PREFIX = "cinem:showtime:";

    @Override
    public SeatLockResponse lockSeats(Long showtimeId, LockSeatsRequest request) {
        log.info("Requesting lock for showtimeId={}, seatCount={}, clientToken={}",
                showtimeId, request.seatIds().size(), request.clientToken());

        Showtime showtime = showtimeRepository.findByIdWithDetails(showtimeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu với ID: " + showtimeId));

        List<PhysicalSeat> seats = physicalSeatRepository.findAllById(request.seatIds());
        if (seats.size() != request.seatIds().size()) {
            throw new BadRequestException("Một số ghế yêu cầu không tồn tại trong hệ thống.");
        }

        Long roomId = showtime.getRoom().getId();
        for (PhysicalSeat seat : seats) {
            if (!seat.getRoom().getId().equals(roomId)) {
                throw new BadRequestException("Ghế " + seat.getSeatCode() + " không thuộc phòng chiếu này.");
            }
        }

        // 1. Kiểm tra ghế đã bán trong PostgreSQL tickets (Permanent Booked check)
        Set<Long> bookedSeatIds = ticketRepository.findBookedSeatIdsByShowtimeId(showtimeId);
        for (PhysicalSeat seat : seats) {
            if (bookedSeatIds.contains(seat.getId())) {
                throw new ConflictException("Ghế " + seat.getSeatCode() + " đã được bán. Vui lòng chọn ghế khác.");
            }
        }

        // 2. Kiểm tra xung đột khóa ghế trong Redis (Ephemeral Lock check)
        for (PhysicalSeat seat : seats) {
            String lockKey = buildSeatLockKey(showtimeId, seat.getId());
            String currentHolder = stringRedisTemplate.opsForValue().get(lockKey);
            if (currentHolder != null && !currentHolder.equals(request.clientToken())) {
                throw new ConflictException("Ghế " + seat.getSeatCode() + " đang được khách hàng khác giữ chỗ. Vui lòng chọn ghế khác.");
            }
        }

        // 3. Thực hiện cấp/gia hạn khóa ghế cho clientToken trên Redis
        long expireAtMs = System.currentTimeMillis() + (LOCK_TTL_SECONDS * 1000);
        String zSetKey = buildZSetKey(showtimeId);

        for (PhysicalSeat seat : seats) {
            String lockKey = buildSeatLockKey(showtimeId, seat.getId());
            stringRedisTemplate.opsForValue().set(lockKey, request.clientToken(), Duration.ofSeconds(LOCK_TTL_SECONDS));
            stringRedisTemplate.opsForZSet().add(zSetKey, seat.getId().toString(), (double) expireAtMs);
        }
        stringRedisTemplate.expire(zSetKey, Duration.ofHours(2));

        Instant expiresAt = Instant.now().plusSeconds(LOCK_TTL_SECONDS);
        log.info("Locked seats successfully for showtimeId={}, clientToken={}, seats={}",
                showtimeId, request.clientToken(), request.seatIds());

        return new SeatLockResponse(
                showtimeId,
                request.clientToken(),
                request.seatIds(),
                expiresAt,
                LOCK_TTL_SECONDS
        );
    }

    @Override
    public void unlockSeats(Long showtimeId, UnlockSeatsRequest request) {
        log.info("Unlocking seats for showtimeId={}, clientToken={}", showtimeId, request.clientToken());
        String zSetKey = buildZSetKey(showtimeId);

        if (request.seatIds() != null && !request.seatIds().isEmpty()) {
            for (Long seatId : request.seatIds()) {
                String lockKey = buildSeatLockKey(showtimeId, seatId);
                String currentHolder = stringRedisTemplate.opsForValue().get(lockKey);
                if (currentHolder != null && currentHolder.equals(request.clientToken())) {
                    stringRedisTemplate.delete(lockKey);
                    stringRedisTemplate.opsForZSet().remove(zSetKey, seatId.toString());
                }
            }
        } else {
            // Mở khóa toàn bộ ghế của clientToken này cho suất chiếu
            Map<Long, String> activeLocks = getActiveLocks(showtimeId);
            for (Map.Entry<Long, String> entry : activeLocks.entrySet()) {
                if (entry.getValue().equals(request.clientToken())) {
                    String lockKey = buildSeatLockKey(showtimeId, entry.getKey());
                    stringRedisTemplate.delete(lockKey);
                    stringRedisTemplate.opsForZSet().remove(zSetKey, entry.getKey().toString());
                }
            }
        }
    }

    @Override
    public Map<Long, String> getActiveLocks(Long showtimeId) {
        String zSetKey = buildZSetKey(showtimeId);
        long nowMs = System.currentTimeMillis();

        // 1. Tự động dọn dẹp các ghế đã hết hạn khỏi ZSET
        stringRedisTemplate.opsForZSet().removeRangeByScore(zSetKey, 0, (double) nowMs);

        // 2. Lấy danh sách seatId còn hiệu lực
        Set<String> activeSeatStrs = stringRedisTemplate.opsForZSet().rangeByScore(zSetKey, (double) nowMs, Double.POSITIVE_INFINITY);
        if (activeSeatStrs == null || activeSeatStrs.isEmpty()) {
            return Collections.emptyMap();
        }

        List<String> seatList = new ArrayList<>(activeSeatStrs);
        List<String> keys = seatList.stream()
                .map(seatIdStr -> buildSeatLockKey(showtimeId, Long.parseLong(seatIdStr)))
                .toList();

        // 3. Batch query MGET để lấy danh sách clientToken tương ứng
        List<String> holders = stringRedisTemplate.opsForValue().multiGet(keys);
        Map<Long, String> activeLocks = new HashMap<>();

        for (int i = 0; i < seatList.size(); i++) {
            Long seatId = Long.parseLong(seatList.get(i));
            String holder = (holders != null && i < holders.size()) ? holders.get(i) : null;
            if (holder != null) {
                activeLocks.put(seatId, holder);
            }
        }

        return activeLocks;
    }

    @Override
    public void releaseLocksForBooking(Long showtimeId, List<Long> seatIds) {
        String zSetKey = buildZSetKey(showtimeId);
        for (Long seatId : seatIds) {
            stringRedisTemplate.delete(buildSeatLockKey(showtimeId, seatId));
            stringRedisTemplate.opsForZSet().remove(zSetKey, seatId.toString());
        }
        log.info("Released Redis seat locks after successful booking: showtimeId={}, seats={}", showtimeId, seatIds);
    }

    private String buildSeatLockKey(Long showtimeId, Long seatId) {
        return LOCK_KEY_PREFIX + showtimeId + ":" + seatId;
    }

    private String buildZSetKey(Long showtimeId) {
        return ZSET_KEY_PREFIX + showtimeId + ":locks";
    }
}

