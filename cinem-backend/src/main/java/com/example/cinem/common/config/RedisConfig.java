package com.example.cinem.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;

import java.util.List;

@Configuration
public class RedisConfig {

    /**
     * Atomic multi-seat lock script (All-or-Nothing).
     * KEYS[1] = zSetKey (cinem:showtime:{showtimeId}:locks)
     * KEYS[2..N+1] = seat lock keys (cinem:lock:{showtimeId}:{seatId})
     * ARGV[1] = clientToken
     * ARGV[2] = lockTtlSeconds
     * ARGV[3] = expireAtMs
     * ARGV[4] = zSetTtlSeconds
     * ARGV[5..N+4] = seatIds matching KEYS[2..N+1]
     *
     * Returns 0 if all seats were locked/extended successfully,
     * or 1..N (1-based index of the first seat held by another clientToken).
     */
    public static final String SEAT_LOCK_LUA = """
            local zSetKey = KEYS[1]
            local clientToken = ARGV[1]
            local lockTtl = tonumber(ARGV[2])
            local expireAtMs = tonumber(ARGV[3])
            local zSetTtl = tonumber(ARGV[4])
            local seatCount = #KEYS - 1

            for i = 1, seatCount do
                local currentHolder = redis.call('GET', KEYS[i + 1])
                if currentHolder and currentHolder ~= clientToken then
                    return i
                end
            end

            for i = 1, seatCount do
                redis.call('SET', KEYS[i + 1], clientToken, 'EX', lockTtl)
                redis.call('ZADD', zSetKey, expireAtMs, ARGV[4 + i])
            end
            redis.call('EXPIRE', zSetKey, zSetTtl)
            return 0
            """;

    /**
     * Atomic owner-verified multi-seat unlock script.
     * KEYS[1] = zSetKey
     * KEYS[2..N+1] = seat lock keys
     * ARGV[1] = clientToken
     * ARGV[2..N+1] = seatIds matching KEYS[2..N+1]
     *
     * Returns the count of seats unlocked.
     */
    public static final String SEAT_UNLOCK_LUA = """
            local zSetKey = KEYS[1]
            local clientToken = ARGV[1]
            local seatCount = #KEYS - 1
            local unlocked = 0

            for i = 1, seatCount do
                local currentHolder = redis.call('GET', KEYS[i + 1])
                if currentHolder == clientToken then
                    redis.call('DEL', KEYS[i + 1])
                    redis.call('ZREM', zSetKey, ARGV[1 + i])
                    unlocked = unlocked + 1
                end
            end
            return unlocked
            """;

    /**
     * Atomic fixed-window rate limiter script.
     * KEYS[1] = rate limit counter key (cinem:ratelimit:{scope}:{identifier})
     * ARGV[1] = windowSeconds
     *
     * Returns {currentCount, ttlSeconds}.
     */
    public static final String RATE_LIMIT_LUA = """
            local current = redis.call('INCR', KEYS[1])
            if current == 1 then
                redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
            end
            local ttl = redis.call('TTL', KEYS[1])
            if ttl < 0 then
                redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
                ttl = tonumber(ARGV[1])
            end
            return {current, ttl}
            """;

    @Bean
    public StringRedisTemplate stringRedisTemplate(RedisConnectionFactory redisConnectionFactory) {
        return new StringRedisTemplate(redisConnectionFactory);
    }

    @Bean("seatLockScript")
    public DefaultRedisScript<Long> seatLockScript() {
        DefaultRedisScript<Long> script = new DefaultRedisScript<>();
        script.setScriptText(SEAT_LOCK_LUA);
        script.setResultType(Long.class);
        return script;
    }

    @Bean("seatUnlockScript")
    public DefaultRedisScript<Long> seatUnlockScript() {
        DefaultRedisScript<Long> script = new DefaultRedisScript<>();
        script.setScriptText(SEAT_UNLOCK_LUA);
        script.setResultType(Long.class);
        return script;
    }

    @Bean("rateLimitScript")
    @SuppressWarnings("rawtypes")
    public DefaultRedisScript<List> rateLimitScript() {
        DefaultRedisScript<List> script = new DefaultRedisScript<>();
        script.setScriptText(RATE_LIMIT_LUA);
        script.setResultType(List.class);
        return script;
    }
}

