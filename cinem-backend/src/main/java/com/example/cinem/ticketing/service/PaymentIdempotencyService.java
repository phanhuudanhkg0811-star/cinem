package com.example.cinem.ticketing.service;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.ticketing.dto.CreatePaymentUrlRequest;
import com.example.cinem.ticketing.dto.PaymentUrlResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentIdempotencyService {

    private static final String KEY_PREFIX = "cinem:idem:pay:";
    private static final String STATUS_IN_PROGRESS = "IN_PROGRESS";
    private static final String STATUS_COMPLETED = "COMPLETED";
    private static final int MAX_KEY_LENGTH = 128;
    private static final Duration IN_PROGRESS_TTL = Duration.ofSeconds(30);
    private static final Duration COMPLETED_TTL = Duration.ofMinutes(10);

    private final StringRedisTemplate stringRedisTemplate;
    private final ObjectMapper objectMapper;

    public record IdempotencyRecord(
            String status,
            String fingerprint,
            PaymentUrlResponse response
    ) {}

    /**
     * Executes payment URL creation idempotently using a two-state Redis record (IN_PROGRESS -> COMPLETED).
     * When idempotencyKey is null or blank, delegates directly to action for full backwards compatibility.
     */
    public PaymentUrlResponse executeIdempotent(
            String rawIdempotencyKey,
            Long userId,
            CreatePaymentUrlRequest request,
            Supplier<PaymentUrlResponse> action) {

        if (rawIdempotencyKey == null || rawIdempotencyKey.isBlank()) {
            return action.get();
        }

        String idempotencyKey = rawIdempotencyKey.trim();
        if (idempotencyKey.length() > MAX_KEY_LENGTH) {
            throw new BadRequestException("Idempotency-Key vượt quá độ dài tối đa " + MAX_KEY_LENGTH + " ký tự.");
        }

        String scope = resolveScope(userId, request.clientToken());
        String redisKey = KEY_PREFIX + scope + ":" + idempotencyKey;
        String fingerprint = computeFingerprint(request);

        String inProgressPayload = serializeRecord(new IdempotencyRecord(STATUS_IN_PROGRESS, fingerprint, null));
        Boolean acquired = stringRedisTemplate.opsForValue().setIfAbsent(redisKey, inProgressPayload, IN_PROGRESS_TTL);

        if (Boolean.TRUE.equals(acquired)) {
            try {
                PaymentUrlResponse result = action.get();
                String completedPayload = serializeRecord(new IdempotencyRecord(STATUS_COMPLETED, fingerprint, result));
                stringRedisTemplate.opsForValue().set(redisKey, completedPayload, COMPLETED_TTL);
                return result;
            } catch (RuntimeException ex) {
                stringRedisTemplate.delete(redisKey);
                throw ex;
            }
        }

        String existingPayload = stringRedisTemplate.opsForValue().get(redisKey);
        if (existingPayload == null) {
            throw new ConflictException("Yêu cầu thanh toán vừa hết hiệu lực xử lý, vui lòng thử lại.");
        }

        IdempotencyRecord existing = deserializeRecord(existingPayload);
        if (!fingerprint.equals(existing.fingerprint())) {
            throw new ConflictException("Idempotency-Key đã được sử dụng cho một yêu cầu thanh toán khác.");
        }

        if (STATUS_IN_PROGRESS.equals(existing.status())) {
            throw new ConflictException("Yêu cầu thanh toán đang được xử lý, vui lòng chờ trong giây lát.");
        }

        if (STATUS_COMPLETED.equals(existing.status()) && existing.response() != null) {
            log.info("Returning cached idempotent payment URL for key={}, orderCode={}",
                    idempotencyKey, existing.response().orderCode());
            return existing.response();
        }

        throw new ConflictException("Trạng thái yêu cầu thanh toán không hợp lệ, vui lòng thử lại.");
    }

    public String computeFingerprint(CreatePaymentUrlRequest request) {
        String sortedSeats = request.seatIds() == null ? ""
                : request.seatIds().stream()
                .sorted()
                .map(String::valueOf)
                .collect(Collectors.joining(","));

        String sortedFnb = request.fnbItems() == null ? ""
                : request.fnbItems().stream()
                .filter(i -> i != null && i.fnbItemId() != null && i.quantity() != null && i.quantity() > 0)
                .sorted(Comparator.comparing(i -> i.fnbItemId()))
                .map(i -> i.fnbItemId() + ":" + i.quantity())
                .collect(Collectors.joining(","));

        String canonical = String.join("|",
                String.valueOf(request.showtimeId()),
                sortedSeats,
                normalize(request.paymentMethod()),
                normalize(request.couponCode()),
                sortedFnb,
                normalize(request.guestEmail()),
                normalize(request.guestPhone())
        );

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(canonical.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }

    private String resolveScope(Long userId, String clientToken) {
        if (userId != null) {
            return "u" + userId;
        }
        if (clientToken != null && !clientToken.isBlank()) {
            return "c" + clientToken.trim();
        }
        return "anon";
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }

    private String serializeRecord(IdempotencyRecord record) {
        try {
            return objectMapper.writeValueAsString(record);
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể tuần tự hóa bản ghi Idempotency.", ex);
        }
    }

    private IdempotencyRecord deserializeRecord(String payload) {
        try {
            return objectMapper.readValue(payload, IdempotencyRecord.class);
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể đọc bản ghi Idempotency từ Redis.", ex);
        }
    }
}
