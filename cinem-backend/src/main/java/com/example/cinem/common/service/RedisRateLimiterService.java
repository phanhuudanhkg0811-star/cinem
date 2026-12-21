package com.example.cinem.common.service;

import com.example.cinem.common.exception.TooManyRequestsException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;

/**
 * Atomic fixed-window rate limiter backed by a Redis Lua script.
 * Fails open if Redis is temporarily unavailable so normal users are not locked out.
 */
@Service
@Slf4j
public class RedisRateLimiterService {

    private static final String KEY_PREFIX = "cinem:ratelimit:";
    private static final long DEFAULT_WINDOW_SECONDS = 60L;

    private final StringRedisTemplate stringRedisTemplate;
    @SuppressWarnings("rawtypes")
    private final DefaultRedisScript<List> rateLimitScript;

    @Value("${cinem.ratelimit.enabled:true}")
    private boolean enabled = true;

    @Value("${cinem.ratelimit.login-max-per-minute:20}")
    private int loginMaxPerMinute = 20;

    @Value("${cinem.ratelimit.bot-max-per-minute:15}")
    private int botMaxPerMinute = 15;

    public RedisRateLimiterService(
            StringRedisTemplate stringRedisTemplate,
            @Qualifier("rateLimitScript") @SuppressWarnings("rawtypes") DefaultRedisScript<List> rateLimitScript) {
        this.stringRedisTemplate = stringRedisTemplate;
        this.rateLimitScript = rateLimitScript;
    }

    public void checkLoginLimit(HttpServletRequest request) {
        String ip = resolveClientIp(request);
        checkLimit(
                "login",
                ip,
                loginMaxPerMinute,
                DEFAULT_WINDOW_SECONDS,
                "Bạn đã gửi quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau %d giây."
        );
    }

    public void checkBotChatLimit(HttpServletRequest request) {
        String ip = resolveClientIp(request);
        checkLimit(
                "bot",
                ip,
                botMaxPerMinute,
                DEFAULT_WINDOW_SECONDS,
                "Bạn đang gửi câu hỏi cho CinemBot quá nhanh. Vui lòng thử lại sau %d giây."
        );
    }

    public void checkLimit(
            String scope,
            String identifier,
            int maxRequests,
            long windowSeconds,
            String errorTemplate) {

        if (!enabled || maxRequests <= 0 || windowSeconds <= 0) {
            return;
        }

        String safeId = (identifier == null || identifier.isBlank()) ? "unknown" : identifier.trim();
        String key = KEY_PREFIX + scope + ":" + safeId;

        List<?> result;
        try {
            result = stringRedisTemplate.execute(
                    rateLimitScript,
                    Collections.singletonList(key),
                    String.valueOf(windowSeconds)
            );
        } catch (Exception ex) {
            log.warn("Redis rate limiter unavailable for scope={}, ip={} (failing open): {}",
                    scope, safeId, ex.getMessage());
            return;
        }

        if (result == null || result.size() < 2) {
            return;
        }

        long currentCount = toLong(result.get(0), 0L);
        long ttlSeconds = Math.max(1L, toLong(result.get(1), windowSeconds));

        if (currentCount > maxRequests) {
            log.warn("Rate limit exceeded: scope={}, ip={}, count={}/{}, retryAfter={}s",
                    scope, safeId, currentCount, maxRequests, ttlSeconds);
            throw new TooManyRequestsException(String.format(errorTemplate, ttlSeconds), ttlSeconds);
        }
    }

    public String resolveClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank() && !"unknown".equalsIgnoreCase(forwarded)) {
            int commaIdx = forwarded.indexOf(',');
            return (commaIdx > 0 ? forwarded.substring(0, commaIdx) : forwarded).trim();
        }
        String remoteAddr = request.getRemoteAddr();
        return (remoteAddr != null && !remoteAddr.isBlank()) ? remoteAddr.trim() : "unknown";
    }

    private long toLong(Object val, long fallback) {
        if (val instanceof Number num) {
            return num.longValue();
        }
        if (val != null) {
            try {
                return Long.parseLong(val.toString());
            } catch (NumberFormatException ignored) {
                return fallback;
            }
        }
        return fallback;
    }
}
