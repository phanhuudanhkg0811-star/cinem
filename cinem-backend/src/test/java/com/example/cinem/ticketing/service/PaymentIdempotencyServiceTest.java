package com.example.cinem.ticketing.service;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.ticketing.dto.CreatePaymentUrlRequest;
import com.example.cinem.ticketing.dto.PaymentUrlResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentIdempotencyServiceTest {

    @Mock
    private StringRedisTemplate stringRedisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    private ObjectMapper objectMapper;
    private PaymentIdempotencyService service;

    private CreatePaymentUrlRequest sampleRequest;
    private PaymentUrlResponse sampleResponse;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        service = new PaymentIdempotencyService(stringRedisTemplate, objectMapper);

        sampleRequest = new CreatePaymentUrlRequest(
                1L,
                List.of(10L, 11L),
                "Nguyen Van A",
                "a@cinem.vn",
                "0909123456",
                "client-tok-1",
                "CINEM20",
                "VNPAY",
                "127.0.0.1",
                List.of()
        );

        sampleResponse = new PaymentUrlResponse(
                "CNM-20261211-AAAA1111",
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TxnRef=CNM-20261211-AAAA1111",
                "VNPAY",
                220000,
                Instant.parse("2026-12-11T10:15:00Z")
        );
    }

    @Test
    void executeIdempotent_withoutKey_executesDirectlyWithoutTouchingRedis() {
        AtomicInteger calls = new AtomicInteger();

        PaymentUrlResponse result = service.executeIdempotent(null, 5L, sampleRequest, () -> {
            calls.incrementAndGet();
            return sampleResponse;
        });

        assertEquals(1, calls.get());
        assertEquals(sampleResponse.orderCode(), result.orderCode());
        verifyNoInteractions(stringRedisTemplate);
    }

    @Test
    void executeIdempotent_firstRequest_acquiresLockAndCachesCompletedResponse() {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.setIfAbsent(eq("cinem:idem:pay:u5:key-1"), anyString(), eq(Duration.ofSeconds(30))))
                .thenReturn(true);

        PaymentUrlResponse result = service.executeIdempotent("key-1", 5L, sampleRequest, () -> sampleResponse);

        assertEquals(sampleResponse.orderCode(), result.orderCode());
        verify(valueOperations).set(eq("cinem:idem:pay:u5:key-1"), contains("\"COMPLETED\""), eq(Duration.ofMinutes(10)));
    }

    @Test
    void executeIdempotent_duplicateCompletedKey_returnsCachedResponseWithoutReexecutingAction() throws Exception {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.setIfAbsent(eq("cinem:idem:pay:u5:key-2"), anyString(), eq(Duration.ofSeconds(30))))
                .thenReturn(false);

        String fingerprint = service.computeFingerprint(sampleRequest);
        String cachedJson = objectMapper.writeValueAsString(
                new PaymentIdempotencyService.IdempotencyRecord("COMPLETED", fingerprint, sampleResponse));
        when(valueOperations.get("cinem:idem:pay:u5:key-2")).thenReturn(cachedJson);

        AtomicInteger calls = new AtomicInteger();
        PaymentUrlResponse result = service.executeIdempotent("key-2", 5L, sampleRequest, () -> {
            calls.incrementAndGet();
            return sampleResponse;
        });

        assertEquals(0, calls.get());
        assertEquals(sampleResponse.orderCode(), result.orderCode());
        assertEquals(sampleResponse.paymentUrl(), result.paymentUrl());
    }

    @Test
    void executeIdempotent_concurrentInProgressKey_throwsConflict() throws Exception {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.setIfAbsent(eq("cinem:idem:pay:u5:key-3"), anyString(), eq(Duration.ofSeconds(30))))
                .thenReturn(false);

        String fingerprint = service.computeFingerprint(sampleRequest);
        String inProgressJson = objectMapper.writeValueAsString(
                new PaymentIdempotencyService.IdempotencyRecord("IN_PROGRESS", fingerprint, null));
        when(valueOperations.get("cinem:idem:pay:u5:key-3")).thenReturn(inProgressJson);

        ConflictException ex = assertThrows(ConflictException.class, () ->
                service.executeIdempotent("key-3", 5L, sampleRequest, () -> sampleResponse));

        assertTrue(ex.getMessage().contains("đang được xử lý"));
    }

    @Test
    void executeIdempotent_sameKeyDifferentPayload_throwsConflict() throws Exception {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.setIfAbsent(eq("cinem:idem:pay:u5:key-4"), anyString(), eq(Duration.ofSeconds(30))))
                .thenReturn(false);

        String differentFingerprint = "0000000000000000000000000000000000000000000000000000000000000000";
        String cachedJson = objectMapper.writeValueAsString(
                new PaymentIdempotencyService.IdempotencyRecord("COMPLETED", differentFingerprint, sampleResponse));
        when(valueOperations.get("cinem:idem:pay:u5:key-4")).thenReturn(cachedJson);

        ConflictException ex = assertThrows(ConflictException.class, () ->
                service.executeIdempotent("key-4", 5L, sampleRequest, () -> sampleResponse));

        assertTrue(ex.getMessage().contains("yêu cầu thanh toán khác"));
    }

    @Test
    void executeIdempotent_whenActionThrows_deletesKeySoClientCanRetry() {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.setIfAbsent(eq("cinem:idem:pay:u5:key-5"), anyString(), eq(Duration.ofSeconds(30))))
                .thenReturn(true);

        assertThrows(IllegalStateException.class, () ->
                service.executeIdempotent("key-5", 5L, sampleRequest, () -> {
                    throw new IllegalStateException("DB timeout");
                }));

        verify(stringRedisTemplate).delete("cinem:idem:pay:u5:key-5");
    }

    @Test
    void executeIdempotent_overlongKey_throwsBadRequest() {
        String tooLongKey = "k".repeat(129);
        assertThrows(BadRequestException.class, () ->
                service.executeIdempotent(tooLongKey, 5L, sampleRequest, () -> sampleResponse));
        verifyNoInteractions(stringRedisTemplate);
    }
}
