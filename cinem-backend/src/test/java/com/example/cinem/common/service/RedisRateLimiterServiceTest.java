package com.example.cinem.common.service;

import com.example.cinem.common.config.RedisConfig;
import com.example.cinem.common.exception.TooManyRequestsException;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RedisRateLimiterServiceTest {

    @Mock
    private StringRedisTemplate stringRedisTemplate;

    @Mock
    private HttpServletRequest httpRequest;

    @SuppressWarnings("rawtypes")
    private DefaultRedisScript<List> rateLimitScript;
    private RedisRateLimiterService rateLimiterService;

    @BeforeEach
    void setUp() {
        RedisConfig redisConfig = new RedisConfig();
        rateLimitScript = redisConfig.rateLimitScript();
        rateLimiterService = new RedisRateLimiterService(stringRedisTemplate, rateLimitScript);
        ReflectionTestUtils.setField(rateLimiterService, "enabled", true);
        ReflectionTestUtils.setField(rateLimiterService, "loginMaxPerMinute", 20);
        ReflectionTestUtils.setField(rateLimiterService, "botMaxPerMinute", 15);
    }

    @Test
    @DisplayName("Allows request when current count is within threshold")
    void checkLimit_withinThreshold_allowsRequest() {
        when(httpRequest.getHeader("X-Forwarded-For")).thenReturn("203.0.113.10, 10.0.0.1");
        when(stringRedisTemplate.execute(eq(rateLimitScript), eq(List.of("cinem:ratelimit:login:203.0.113.10")), eq("60")))
                .thenReturn(List.of(5L, 48L));

        rateLimiterService.checkLoginLimit(httpRequest);

        verify(stringRedisTemplate).execute(eq(rateLimitScript), eq(List.of("cinem:ratelimit:login:203.0.113.10")), eq("60"));
    }

    @Test
    @DisplayName("Throws TooManyRequestsException with Retry-After TTL when exceeding limit")
    void checkLimit_exceedsThreshold_throws429() {
        when(httpRequest.getHeader("X-Forwarded-For")).thenReturn(null);
        when(httpRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        when(stringRedisTemplate.execute(eq(rateLimitScript), eq(List.of("cinem:ratelimit:bot:127.0.0.1")), eq("60")))
                .thenReturn(List.of(16L, 37L));

        assertThatThrownBy(() -> rateLimiterService.checkBotChatLimit(httpRequest))
                .isInstanceOf(TooManyRequestsException.class)
                .hasMessageContaining("37 giây")
                .satisfies(ex -> assertThat(((TooManyRequestsException) ex).getRetryAfterSeconds()).isEqualTo(37L));
    }

    @Test
    @DisplayName("Skips Redis check completely when rate limiter is disabled")
    void checkLimit_whenDisabled_skipsRedis() {
        ReflectionTestUtils.setField(rateLimiterService, "enabled", false);

        rateLimiterService.checkLoginLimit(httpRequest);

        verifyNoInteractions(stringRedisTemplate);
    }

    @Test
    @DisplayName("Fails open without throwing when Redis is unavailable")
    void checkLimit_whenRedisThrows_failsOpen() {
        when(httpRequest.getRemoteAddr()).thenReturn("192.168.1.5");
        when(stringRedisTemplate.execute(eq(rateLimitScript), anyList(), any(Object[].class)))
                .thenThrow(new RuntimeException("Redis timeout"));

        rateLimiterService.checkLoginLimit(httpRequest);
    }
}
