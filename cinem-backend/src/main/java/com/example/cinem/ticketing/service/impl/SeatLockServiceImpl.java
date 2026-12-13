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
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Slf4j
public class SeatLockServiceImpl implements SeatLockService {

    // Ownership and the exact expiry are read atomically, so an expired lock that
    // another client has just acquired never contributes its deadline.
    private static final DefaultRedisScript<Long> OWNED_LOCK_EXPIRY_SCRIPT = new DefaultRedisScript<>("""
            local earliest = nil
            for i = 1, #KEYS do
                if redis.call('GET', KEYS[i]) ~= ARGV[1] then
                    return 0
                end
                local expiry = redis.call('PEXPIRETIME', KEYS[i])
                if expiry <= 0 then
                    return 0
                end
                if not earliest or expiry < earliest then
                    earliest = expiry
                end
            end
            return earliest or 0
            """, Long.class);

    private final StringRedisTemplate stringRedisTemplate;
    private final ShowtimeRepository showtimeRepository;
    private final PhysicalSeatRepository physicalSeatRepository;
    private final TicketRepository ticketRepository;
    private final DefaultRedisScript<Long> seatLockScript;
    private final DefaultRedisScript<Long> seatUnlockScript;

    private static final long LOCK_TTL_SECONDS = 300; // 5 phút giữ chỗ
    private static final long ZSET_TTL_SECONDS = 7200; // 2 giờ dọn rác ZSet
    private static final String LOCK_KEY_PREFIX = "cinem:lock:";
    private static final String ZSET_KEY_PREFIX = "cinem:showtime:";

    public SeatLockServiceImpl(
            StringRedisTemplate stringRedisTemplate,
            ShowtimeRepository showtimeRepository,
            PhysicalSeatRepository physicalSeatRepository,
            TicketRepository ticketRepository,
            @Qualifier("seatLockScript") DefaultRedisScript<Long> seatLockScript,
            @Qualifier("seatUnlockScript") DefaultRedisScript<Long> seatUnlockScript) {
        this.stringRedisTemplate = stringRedisTemplate;
        this.showtimeRepository = showtimeRepository;
        this.physicalSeatRepository = physicalSeatRepository;
        this.ticketRepository = ticketRepository;
        this.seatLockScript = seatLockScript;
        this.seatUnlockScript = seatUnlockScript;
    }

    @Override
    public SeatLockResponse lockSeats(Long showtimeId, LockSeatsRequest request) {
        log.info("Requesting atomic lock for showtimeId={}, seatCount={}, clientToken={}",
                showtimeId, request.seatIds().size(), request.clientToken());

        Showtime showtime = showtimeRepository.findByIdWithDetails(showtimeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu với ID: " + showtimeId));

        List<PhysicalSeat> foundSeats = physicalSeatRepository.findAllById(request.seatIds());
        if (foundSeats.size() != request.seatIds().size()) {
            throw new BadRequestException("Một số ghế yêu cầu không tồn tại trong hệ thống.");
        }

        // Preserve request seat ordering so Lua 1-based conflict index maps to exact seat
        Map<Long, PhysicalSeat> seatById = foundSeats.stream()
                .collect(Collectors.toMap(PhysicalSeat::getId, Function.identity()));
        List<PhysicalSeat> orderedSeats = request.seatIds().stream()
                .map(seatById::get)
                .toList();

        Long roomId = showtime.getRoom().getId();
        for (PhysicalSeat seat : orderedSeats) {
            if (!seat.getRoom().getId().equals(roomId)) {
                throw new BadRequestException("Ghế " + seat.getSeatCode() + " không thuộc phòng chiếu này.");
            }
        }

        // 1. Kiểm tra ghế đã bán trong PostgreSQL tickets (Permanent Booked check)
        Set<Long> bookedSeatIds = ticketRepository.findBookedSeatIdsByShowtimeId(showtimeId);
        for (PhysicalSeat seat : orderedSeats) {
            if (bookedSeatIds.contains(seat.getId())) {
                throw new ConflictException("Ghế " + seat.getSeatCode() + " đã được bán. Vui lòng chọn ghế khác.");
            }
        }

        // 2. Thực hiện kiểm tra xung đột + khóa toàn bộ cụm ghế nguyên tử bằng Redis Lua Script (All-or-Nothing)
        long expireAtMs = System.currentTimeMillis() + (LOCK_TTL_SECONDS * 1000);
        String zSetKey = buildZSetKey(showtimeId);

        List<String> keys = new ArrayList<>(orderedSeats.size() + 1);
        keys.add(zSetKey);
        for (PhysicalSeat seat : orderedSeats) {
            keys.add(buildSeatLockKey(showtimeId, seat.getId()));
        }

        Object[] args = new Object[4 + orderedSeats.size()];
        args[0] = request.clientToken();
        args[1] = String.valueOf(LOCK_TTL_SECONDS);
        args[2] = String.valueOf(expireAtMs);
        args[3] = String.valueOf(ZSET_TTL_SECONDS);
        for (int i = 0; i < orderedSeats.size(); i++) {
            args[4 + i] = orderedSeats.get(i).getId().toString();
        }

        Long result = stringRedisTemplate.execute(seatLockScript, keys, args);
        if (result == null) {
            throw new IllegalStateException("Không nhận được phản hồi từ Redis khi thực thi khóa ghế nguyên tử.");
        }
        if (result > 0) {
            int conflictIdx = Math.toIntExact(result) - 1;
            String conflictSeatCode = (conflictIdx >= 0 && conflictIdx < orderedSeats.size())
                    ? orderedSeats.get(conflictIdx).getSeatCode()
                    : "được chọn";
            throw new ConflictException("Ghế " + conflictSeatCode + " đang được khách hàng khác giữ chỗ. Vui lòng chọn ghế khác.");
        }

        Instant expiresAt = Instant.now().plusSeconds(LOCK_TTL_SECONDS);
        log.info("Locked seats atomically for showtimeId={}, clientToken={}, seats={}",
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
        log.info("Unlocking seats atomically for showtimeId={}, clientToken={}", showtimeId, request.clientToken());
        List<Long> targetSeatIds;

        if (request.seatIds() != null && !request.seatIds().isEmpty()) {
            targetSeatIds = request.seatIds();
        } else {
            // Mở khóa toàn bộ ghế của clientToken này cho suất chiếu
            Map<Long, String> activeLocks = getActiveLocks(showtimeId);
            targetSeatIds = activeLocks.entrySet().stream()
                    .filter(entry -> entry.getValue().equals(request.clientToken()))
                    .map(Map.Entry::getKey)
                    .toList();
        }

        if (targetSeatIds.isEmpty()) {
            return;
        }

        String zSetKey = buildZSetKey(showtimeId);
        List<String> keys = new ArrayList<>(targetSeatIds.size() + 1);
        keys.add(zSetKey);
        for (Long seatId : targetSeatIds) {
            keys.add(buildSeatLockKey(showtimeId, seatId));
        }

        Object[] args = new Object[1 + targetSeatIds.size()];
        args[0] = request.clientToken();
        for (int i = 0; i < targetSeatIds.size(); i++) {
            args[1 + i] = targetSeatIds.get(i).toString();
        }

        Long unlockedCount = stringRedisTemplate.execute(seatUnlockScript, keys, args);
        log.info("Unlocked {} seat(s) for showtimeId={}, clientToken={}", unlockedCount, showtimeId, request.clientToken());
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
    public Instant getOwnedLockExpiry(Long showtimeId, List<Long> seatIds, String clientToken) {
        if (clientToken == null || clientToken.isBlank() || seatIds == null || seatIds.isEmpty()) {
            return null;
        }
        List<String> keys = seatIds.stream().map(seatId -> buildSeatLockKey(showtimeId, seatId)).toList();
        Long expiry = stringRedisTemplate.execute(OWNED_LOCK_EXPIRY_SCRIPT, keys, clientToken);
        return expiry != null && expiry > 0 ? Instant.ofEpochMilli(expiry) : null;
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

