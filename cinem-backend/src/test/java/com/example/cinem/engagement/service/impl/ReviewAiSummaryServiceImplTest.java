package com.example.cinem.engagement.service.impl;

import com.example.cinem.engagement.dto.ReviewAiSummaryDTO;
import com.example.cinem.engagement.entity.MovieReview;
import com.example.cinem.engagement.entity.ReviewAiSummary;
import com.example.cinem.engagement.repository.MovieReviewRepository;
import com.example.cinem.engagement.repository.ReviewAiSummaryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.parallel.ResourceLock;
import org.junit.jupiter.api.parallel.Resources;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReviewAiSummaryServiceImplTest {

    @Mock
    private MovieReviewRepository reviewRepository;

    @Mock
    private ReviewAiSummaryRepository summaryRepository;

    @Mock
    private StringRedisTemplate stringRedisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    private ObjectMapper objectMapper;
    private ReviewAiSummaryServiceImpl service;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        lenient().when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        service = new ReviewAiSummaryServiceImpl(
                reviewRepository,
                summaryRepository,
                objectMapper,
                stringRedisTemplate,
                "",
                "gemini-2.5-flash",
                30L
        );
    }

    @Test
    @DisplayName("Returns empty consensus when movie has zero reviews")
    void getOrGenerateSummary_noReviews_returnsEmptyNotice() {
        when(reviewRepository.findByMovieIdOrderByCreatedAtDesc(eq(1L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));
        when(reviewRepository.calculateAverageAndCount(1L))
                .thenReturn(new Object[]{new Object[]{0.0, 0L}});

        ReviewAiSummaryDTO dto = service.getOrGenerateSummary(1L, false);

        assertThat(dto.totalAnalyzedReviews()).isZero();
        assertThat(dto.consensus()).contains("Chưa có đánh giá nào");
        assertThat(dto.pros()).isEmpty();
        verify(summaryRepository, never()).save(any());
    }

    @Test
    @DisplayName("Returns cached summary without regenerating when review count matches")
    void getOrGenerateSummary_cachedAndNotRefreshed_returnsCache() {
        MovieReview review = MovieReview.builder().id(1L).ratingStars(5).reviewText("Phim hay").build();
        when(reviewRepository.findByMovieIdOrderByCreatedAtDesc(eq(2L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(review)));
        when(reviewRepository.calculateAverageAndCount(2L))
                .thenReturn(new Object[]{new Object[]{5.0, 1L}});

        ReviewAiSummary cached = ReviewAiSummary.builder()
                .id(10L)
                .movieId(2L)
                .summaryText("Cached summary")
                .prosConsJson(Map.of("pros", List.of("Great visuals"), "cons", List.of(), "sentimentScore", 0.95, "generatedByAi", true))
                .totalAnalyzedReviews(1)
                .lastUpdated(Instant.now())
                .build();
        when(summaryRepository.findByMovieId(2L)).thenReturn(Optional.of(cached));

        ReviewAiSummaryDTO dto = service.getOrGenerateSummary(2L, false);

        assertThat(dto.consensus()).isEqualTo("Cached summary");
        assertThat(dto.pros()).containsExactly("Great visuals");
        assertThat(dto.generatedByAi()).isTrue();
        verify(summaryRepository, never()).save(any());
    }

    @Test
    @DisplayName("Falls back to local aggregation and saves cache when Gemini API key is blank")
    void getOrGenerateSummary_noGeminiKey_usesLocalFallbackAndSaves() {
        MovieReview positive = MovieReview.builder().id(1L).ratingStars(5).reviewText("Hình ảnh quá xuất sắc").build();
        MovieReview negative = MovieReview.builder().id(2L).ratingStars(2).reviewText("Nhịp phim hơi chậm ở đầu").build();
        when(reviewRepository.findByMovieIdOrderByCreatedAtDesc(eq(3L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(positive, negative)));
        when(reviewRepository.calculateAverageAndCount(3L))
                .thenReturn(new Object[]{new Object[]{3.5, 2L}});
        when(summaryRepository.findByMovieId(3L)).thenReturn(Optional.empty());
        when(summaryRepository.save(any(ReviewAiSummary.class))).thenAnswer(inv -> inv.getArgument(0));

        ReviewAiSummaryDTO dto = service.getOrGenerateSummary(3L, false);

        assertThat(dto.totalAnalyzedReviews()).isEqualTo(2);
        assertThat(dto.pros()).containsExactly("Hình ảnh quá xuất sắc");
        assertThat(dto.cons()).containsExactly("Nhịp phim hơi chậm ở đầu");
        assertThat(dto.generatedByAi()).isFalse();
        assertThat(dto.sentimentScore()).isEqualTo(0.7);
        verify(summaryRepository, times(1)).save(any(ReviewAiSummary.class));
    }

    @Test
    @ResourceLock(Resources.LOCALE)
    void fallbackUsesDecimalPointWithVietnameseFormattingLocale() {
        MovieReview review = MovieReview.builder().ratingStars(5).reviewText("Xuất sắc").build();
        when(reviewRepository.findByMovieIdOrderByCreatedAtDesc(eq(4L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(review)));
        when(summaryRepository.save(any(ReviewAiSummary.class))).thenAnswer(inv -> inv.getArgument(0));
        Locale previous = Locale.getDefault(Locale.Category.FORMAT);
        try {
            Locale.setDefault(Locale.Category.FORMAT, Locale.forLanguageTag("vi-VN"));
            assertThat(service.getOrGenerateSummary(4L, false).consensus()).contains("5.0/5");
        } finally {
            Locale.setDefault(Locale.Category.FORMAT, previous);
        }
    }

    @Test
    @DisplayName("Recomputes and updates summary when forceRefresh=true despite matching cache count")
    void getOrGenerateSummary_forceRefresh_recomputesAndUpdatesCache() {
        MovieReview review = MovieReview.builder().id(5L).ratingStars(5).reviewText("Phim rat dang xem").build();
        when(reviewRepository.findByMovieIdOrderByCreatedAtDesc(eq(4L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(review)));
        when(reviewRepository.calculateAverageAndCount(4L))
                .thenReturn(new Object[]{new Object[]{5.0, 1L}});

        ReviewAiSummary existing = ReviewAiSummary.builder()
                .id(12L)
                .movieId(4L)
                .summaryText("Old summary")
                .totalAnalyzedReviews(1)
                .lastUpdated(Instant.now().minusSeconds(3600))
                .build();
        when(summaryRepository.findByMovieId(4L)).thenReturn(Optional.of(existing));
        when(summaryRepository.save(any(ReviewAiSummary.class))).thenAnswer(inv -> inv.getArgument(0));

        ReviewAiSummaryDTO dto = service.getOrGenerateSummary(4L, true);

        assertThat(dto.consensus()).contains("5.0/5");
        assertThat(dto.pros()).containsExactly("Phim rat dang xem");
        verify(summaryRepository, times(1)).save(existing);
        verify(valueOperations).set(eq("cinem:ai:review-summary:4"), anyString(), eq(Duration.ofMinutes(30)));
    }

    @Test
    @DisplayName("Plan 07: Returns cached DTO directly from Redis L1 without querying PostgreSQL")
    void getOrGenerateSummary_redisCacheHit_skipsDatabaseQueries() throws Exception {
        ReviewAiSummaryDTO cachedDto = new ReviewAiSummaryDTO(
                9L, "Redis cached consensus", List.of("Âm thanh đỉnh"), List.of(), 0.92, 12, true, Instant.now());
        when(valueOperations.get("cinem:ai:review-summary:9"))
                .thenReturn(objectMapper.writeValueAsString(cachedDto));

        ReviewAiSummaryDTO result = service.getOrGenerateSummary(9L, false);

        assertThat(result.consensus()).isEqualTo("Redis cached consensus");
        assertThat(result.totalAnalyzedReviews()).isEqualTo(12);
        verifyNoInteractions(reviewRepository);
        verifyNoInteractions(summaryRepository);
    }

    @Test
    @DisplayName("Plan 07: Falls back gracefully to DB when Redis throws an exception (fail-open)")
    void getOrGenerateSummary_redisDown_fallsBackToDatabase() {
        when(valueOperations.get("cinem:ai:review-summary:10"))
                .thenThrow(new RuntimeException("Redis connection refused"));
        when(reviewRepository.findByMovieIdOrderByCreatedAtDesc(eq(10L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));
        when(reviewRepository.calculateAverageAndCount(10L))
                .thenReturn(new Object[]{new Object[]{0.0, 0L}});

        ReviewAiSummaryDTO dto = service.getOrGenerateSummary(10L, false);

        assertThat(dto.totalAnalyzedReviews()).isZero();
        assertThat(dto.consensus()).contains("Chưa có đánh giá nào");
    }

    @Test
    void evictCacheDeletesL2InTransactionAndDefersRedisUntilCommit() {
        TransactionSynchronizationManager.initSynchronization();
        try {
            service.evictCache(7L);
            verify(summaryRepository).deleteByMovieId(7L);
            verify(stringRedisTemplate, never()).delete(anyString());
            TransactionSynchronizationManager.getSynchronizations().forEach(TransactionSynchronization::afterCommit);
            verify(stringRedisTemplate).delete("cinem:ai:review-summary:7");
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void evictCacheKeepsRedisEntryOnRollback() {
        TransactionSynchronizationManager.initSynchronization();
        try {
            service.evictCache(7L);
            TransactionSynchronizationManager.getSynchronizations().forEach(
                    sync -> sync.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));
            verify(stringRedisTemplate, never()).delete(anyString());
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    @DisplayName("Plan 07: evictCache deletes Redis L1 summary key for movie")
    void evictCache_deletesMovieKeyFromRedis() {
        service.evictCache(7L);

        verify(stringRedisTemplate).delete("cinem:ai:review-summary:7");
    }
}
