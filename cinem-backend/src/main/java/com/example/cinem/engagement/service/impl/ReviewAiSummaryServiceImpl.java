package com.example.cinem.engagement.service.impl;

import com.example.cinem.engagement.dto.ReviewAiSummaryDTO;
import com.example.cinem.engagement.entity.MovieReview;
import com.example.cinem.engagement.entity.ReviewAiSummary;
import com.example.cinem.engagement.repository.MovieReviewRepository;
import com.example.cinem.engagement.repository.ReviewAiSummaryRepository;
import com.example.cinem.engagement.service.ReviewAiSummaryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class ReviewAiSummaryServiceImpl implements ReviewAiSummaryService {

    private static final Logger log = LoggerFactory.getLogger(ReviewAiSummaryServiceImpl.class);
    private static final int MAX_REVIEWS_TO_ANALYZE = 30;
    private static final String CACHE_KEY_PREFIX = "cinem:ai:review-summary:";
    private static final String GEMINI_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}";

    private final MovieReviewRepository reviewRepository;
    private final ReviewAiSummaryRepository summaryRepository;
    private final ObjectMapper objectMapper;
    private final StringRedisTemplate stringRedisTemplate;
    private final RestClient restClient;
    private final String geminiApiKey;
    private final String geminiModel;
    private final long cacheTtlMinutes;

    @Autowired
    public ReviewAiSummaryServiceImpl(
            MovieReviewRepository reviewRepository,
            ReviewAiSummaryRepository summaryRepository,
            ObjectMapper objectMapper,
            StringRedisTemplate stringRedisTemplate,
            @Value("${cinem.gemini.api-key:}") String geminiApiKey,
            @Value("${cinem.gemini.summary-model:gemini-2.5-flash}") String geminiModel,
            @Value("${cinem.cache.review-summary-ttl-minutes:30}") long cacheTtlMinutes) {
        this.reviewRepository = reviewRepository;
        this.summaryRepository = summaryRepository;
        this.objectMapper = objectMapper;
        this.stringRedisTemplate = stringRedisTemplate;
        this.geminiApiKey = geminiApiKey == null ? "" : geminiApiKey.trim();
        this.geminiModel = geminiModel == null || geminiModel.isBlank() ? "gemini-2.5-flash" : geminiModel.trim();
        this.cacheTtlMinutes = cacheTtlMinutes > 0 ? cacheTtlMinutes : 30L;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(20000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    @Override
    @Transactional
    public ReviewAiSummaryDTO getOrGenerateSummary(Long movieId, boolean forceRefresh) {
        // L1 Cache-Aside lookup on Redis (skips all DB queries and Gemini calls on hit)
        if (!forceRefresh) {
            ReviewAiSummaryDTO redisCached = readFromRedisCache(movieId);
            if (redisCached != null) {
                log.debug("Redis L1 cache HIT for movie review AI summary: movieId={}", movieId);
                return redisCached;
            }
        }

        List<MovieReview> recentReviews = reviewRepository
                .findByMovieIdOrderByCreatedAtDesc(movieId, PageRequest.of(0, MAX_REVIEWS_TO_ANALYZE))
                .getContent();

        List<MovieReview> textReviews = recentReviews.stream()
                .filter(r -> r.getReviewText() != null && !r.getReviewText().isBlank())
                .toList();

        Object[] rawStats = reviewRepository.calculateAverageAndCount(movieId);
        Object[] stats = (rawStats != null && rawStats.length > 0 && rawStats[0] instanceof Object[] nested)
                ? nested
                : rawStats;

        double avgRating = stats != null && stats.length > 0 && stats[0] instanceof Number num
                ? num.doubleValue()
                : recentReviews.stream()
                        .filter(r -> r.getRatingStars() != null)
                        .mapToInt(MovieReview::getRatingStars)
                        .average()
                        .orElse(0.0);
        int totalCount = stats != null && stats.length > 1 && stats[1] instanceof Number num
                ? num.intValue()
                : recentReviews.size();

        if (textReviews.isEmpty()) {
            ReviewAiSummaryDTO emptyDto = new ReviewAiSummaryDTO(
                    movieId,
                    totalCount == 0
                            ? "Chưa có đánh giá nào cho phim này."
                            : "Khán giả mới chấm điểm sao, chưa có đủ nhận xét chi tiết để tổng hợp.",
                    Collections.emptyList(),
                    Collections.emptyList(),
                    clampScore(avgRating / 5.0),
                    totalCount,
                    false,
                    Instant.now()
            );
            writeToRedisCache(movieId, emptyDto);
            return emptyDto;
        }

        Optional<ReviewAiSummary> cachedOpt = summaryRepository.findByMovieId(movieId);
        if (!forceRefresh && cachedOpt.isPresent()) {
            ReviewAiSummary cached = cachedOpt.get();
            if (Objects.equals(cached.getTotalAnalyzedReviews(), totalCount)) {
                ReviewAiSummaryDTO dto = toDto(cached);
                writeToRedisCache(movieId, dto);
                return dto;
            }
        }

        GeneratedSummary generated = tryGenerateWithGemini(textReviews, avgRating)
                .orElseGet(() -> buildFallbackSummary(textReviews, avgRating));

        Map<String, Object> prosConsJson = new LinkedHashMap<>();
        prosConsJson.put("pros", generated.pros());
        prosConsJson.put("cons", generated.cons());
        prosConsJson.put("sentimentScore", generated.sentimentScore());
        prosConsJson.put("generatedByAi", generated.generatedByAi());

        ReviewAiSummary entity = cachedOpt.orElseGet(() -> ReviewAiSummary.builder().movieId(movieId).build());
        entity.setSummaryText(generated.consensus());
        entity.setProsConsJson(prosConsJson);
        entity.setTotalAnalyzedReviews(totalCount);
        entity.setLastUpdated(Instant.now());

        ReviewAiSummary saved = summaryRepository.save(entity);
        ReviewAiSummaryDTO resultDto = toDto(saved);
        writeToRedisCache(movieId, resultDto);
        return resultDto;
    }

    @Override
    @Transactional
    public void evictCache(Long movieId) {
        if (movieId == null) {
            return;
        }
        summaryRepository.deleteByMovieId(movieId);
        // Keep L1 until the L2 deletion commits; a rollback should leave both caches intact.
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    evictRedisCache(movieId);
                }
            });
        } else {
            evictRedisCache(movieId);
        }
    }

    private void evictRedisCache(Long movieId) {
        if (stringRedisTemplate == null) {
            return;
        }
        try {
            stringRedisTemplate.delete(buildCacheKey(movieId));
            log.debug("Evicted Redis L1 cache for movie review AI summary: movieId={}", movieId);
        } catch (Exception ex) {
            log.warn("Failed to evict Redis cache for movieId={}: {}", movieId, ex.getMessage());
        }
    }

    private ReviewAiSummaryDTO readFromRedisCache(Long movieId) {
        if (stringRedisTemplate == null) {
            return null;
        }
        try {
            String json = stringRedisTemplate.opsForValue().get(buildCacheKey(movieId));
            if (json == null || json.isBlank()) {
                return null;
            }
            return objectMapper.readValue(json, ReviewAiSummaryDTO.class);
        } catch (Exception ex) {
            log.warn("Redis L1 cache read failed for movieId={} (falling back to DB): {}", movieId, ex.getMessage());
            return null;
        }
    }

    private void writeToRedisCache(Long movieId, ReviewAiSummaryDTO dto) {
        if (stringRedisTemplate == null || dto == null) {
            return;
        }
        try {
            String json = objectMapper.writeValueAsString(dto);
            stringRedisTemplate.opsForValue().set(buildCacheKey(movieId), json, Duration.ofMinutes(cacheTtlMinutes));
        } catch (Exception ex) {
            log.warn("Redis L1 cache write failed for movieId={} (continuing): {}", movieId, ex.getMessage());
        }
    }

    private String buildCacheKey(Long movieId) {
        return CACHE_KEY_PREFIX + movieId;
    }

    private Optional<GeneratedSummary> tryGenerateWithGemini(List<MovieReview> reviews, double avgRating) {
        if (geminiApiKey.isBlank()) {
            return Optional.empty();
        }

        StringBuilder reviewLines = new StringBuilder();
        for (int i = 0; i < reviews.size(); i++) {
            MovieReview r = reviews.get(i);
            reviewLines.append(i + 1)
                    .append(". [")
                    .append(r.getRatingStars())
                    .append("/5] ")
                    .append(r.getReviewText().trim())
                    .append('\n');
        }

        String prompt = """
                Bạn là trợ lý tổng hợp đánh giá phim cho rạp Cinem.
                Dưới đây là các nhận xét thực tế của khán giả (điểm trung bình hiện tại: %.2f/5):
                %s
                Hãy tổng hợp trung thực bằng tiếng Việt và trả về JSON đúng cấu trúc:
                {
                  "consensus": "1-2 câu tóm tắt nhận định chung của khán giả",
                  "pros": ["tối đa 3 ưu điểm nổi bật được khen"],
                  "cons": ["tối đa 3 điểm trừ hoặc lưu ý được nhắc đến, trả [] nếu hầu như không có"],
                  "sentimentScore": 0.85
                }
                """.formatted(avgRating, reviewLines);

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of(
                        "temperature", 0.2,
                        "responseMimeType", "application/json"
                )
        );

        try {
            String requestJson = objectMapper.writeValueAsString(requestBody);
            String rawResponse = restClient.post()
                    .uri(GEMINI_ENDPOINT, geminiModel, geminiApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(requestJson)
                    .retrieve()
                    .body(String.class);

            if (rawResponse == null || rawResponse.isBlank()) {
                return Optional.empty();
            }

            JsonNode root = objectMapper.readTree(rawResponse);
            String jsonText = root.path("candidates").path(0)
                    .path("content").path("parts").path(0)
                    .path("text").asText("");
            if (jsonText.isBlank()) {
                return Optional.empty();
            }

            JsonNode parsed = objectMapper.readTree(stripCodeFence(jsonText));
            String consensus = parsed.path("consensus").asText("").trim();
            if (consensus.isBlank()) {
                return Optional.empty();
            }

            List<String> pros = extractStringList(parsed.path("pros"), 3);
            List<String> cons = extractStringList(parsed.path("cons"), 3);
            double sentiment = parsed.has("sentimentScore") && parsed.path("sentimentScore").isNumber()
                    ? clampScore(parsed.path("sentimentScore").asDouble())
                    : clampScore(avgRating / 5.0);

            return Optional.of(new GeneratedSummary(consensus, pros, cons, sentiment, true));
        } catch (Exception ex) {
            log.warn("Gemini review summary failed, falling back to local aggregation: {}", ex.getMessage());
            return Optional.empty();
        }
    }

    private GeneratedSummary buildFallbackSummary(List<MovieReview> reviews, double avgRating) {
        List<String> pros = reviews.stream()
                .filter(r -> r.getRatingStars() != null && r.getRatingStars() >= 4)
                .map(r -> truncate(r.getReviewText(), 110))
                .distinct()
                .limit(3)
                .toList();

        List<String> cons = reviews.stream()
                .filter(r -> r.getRatingStars() != null && r.getRatingStars() <= 2)
                .map(r -> truncate(r.getReviewText(), 110))
                .distinct()
                .limit(3)
                .toList();

        String tone = avgRating >= 4.0
                ? "Đa số khán giả đánh giá tích cực về trải nghiệm xem phim."
                : avgRating >= 3.0
                ? "Nhận xét của khán giả nhìn chung ở mức khá với nhiều góc nhìn khác nhau."
                : "Phim nhận được nhiều ý kiến góp ý trái chiều từ khán giả.";

        String consensus = String.format(Locale.ROOT,
                "%s Điểm trung bình đạt %.1f/5 dựa trên %d nhận xét chi tiết.",
                tone, avgRating, reviews.size()
        );

        return new GeneratedSummary(consensus, pros, cons, clampScore(avgRating / 5.0), false);
    }

    private ReviewAiSummaryDTO toDto(ReviewAiSummary entity) {
        Map<String, Object> json = entity.getProsConsJson() != null ? entity.getProsConsJson() : Collections.emptyMap();
        List<String> pros = toStringList(json.get("pros"));
        List<String> cons = toStringList(json.get("cons"));
        double sentiment = json.get("sentimentScore") instanceof Number num ? clampScore(num.doubleValue()) : 0.0;
        boolean generatedByAi = Boolean.TRUE.equals(json.get("generatedByAi"));

        return new ReviewAiSummaryDTO(
                entity.getMovieId(),
                entity.getSummaryText(),
                pros,
                cons,
                sentiment,
                entity.getTotalAnalyzedReviews() != null ? entity.getTotalAnalyzedReviews() : 0,
                generatedByAi,
                entity.getLastUpdated()
        );
    }

    private static List<String> extractStringList(JsonNode node, int limit) {
        if (!node.isArray()) return Collections.emptyList();
        List<String> result = new ArrayList<>();
        for (JsonNode item : node) {
            String text = item.asText("").trim();
            if (!text.isEmpty()) {
                result.add(text);
                if (result.size() >= limit) break;
            }
        }
        return result;
    }

    private static List<String> toStringList(Object value) {
        if (!(value instanceof List<?> list)) return Collections.emptyList();
        return list.stream()
                .filter(Objects::nonNull)
                .map(Object::toString)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    private static String stripCodeFence(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            int lastFence = trimmed.lastIndexOf("```");
            if (firstNewline > 0 && lastFence > firstNewline) {
                return trimmed.substring(firstNewline + 1, lastFence).trim();
            }
        }
        return trimmed;
    }

    private static String truncate(String text, int maxLen) {
        String cleaned = text == null ? "" : text.trim().replaceAll("\\s+", " ");
        return cleaned.length() <= maxLen ? cleaned : cleaned.substring(0, maxLen - 1) + "…";
    }

    private static double clampScore(double value) {
        return Math.round(Math.max(0.0, Math.min(1.0, value)) * 100.0) / 100.0;
    }

    private record GeneratedSummary(
            String consensus,
            List<String> pros,
            List<String> cons,
            double sentimentScore,
            boolean generatedByAi
    ) {
    }
}
