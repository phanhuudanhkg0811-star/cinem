package com.example.cinem.engagement.service.impl;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.engagement.dto.*;
import com.example.cinem.engagement.entity.MovieReview;
import com.example.cinem.engagement.event.MovieReviewChangedEvent;
import com.example.cinem.engagement.repository.MovieReviewRepository;
import com.example.cinem.engagement.service.MovieReviewService;
import com.example.cinem.engagement.service.ProfanityFilterService;
import com.example.cinem.engagement.service.ReviewAiSummaryService;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class MovieReviewServiceImpl implements MovieReviewService {

    private final MovieReviewRepository movieReviewRepository;
    private final MovieRepository movieRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final ProfanityFilterService profanityFilterService;
    private final ReviewAiSummaryService reviewAiSummaryService;
    private final ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public ReviewResponseDTO submitReview(Long movieId, Long userId, CreateReviewRequest request) {
        log.info("Submitting review for movieId={} by userId={}", movieId, userId);

        Movie movie = movieRepository.findById(movieId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim với mã: " + movieId));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản người dùng với mã: " + userId));

        // 1. Gating check: Must have a ticket with CHECKED_IN status for this movie
        boolean hasCheckedInTicket = ticketRepository.hasCheckedInTicketForMovie(userId, movieId);
        if (!hasCheckedInTicket) {
            throw new ForbiddenException(
                    "Bạn chỉ có thể đánh giá sau khi đã mua vé và hoàn tất thủ tục soát vé (CHECKED_IN) tại rạp."
            );
        }

        // 2. Profanity check
        if (profanityFilterService.containsProfanity(request.reviewText())) {
            throw new BadRequestException(
                    "Nội dung đánh giá chứa từ ngữ không phù hợp với chuẩn mực cộng đồng. Vui lòng kiểm tra và chỉnh sửa lại."
            );
        }

        // 3. Upsert review
        Optional<MovieReview> existingOpt = movieReviewRepository.findByMovieIdAndUserId(movieId, userId);
        MovieReview review;
        if (existingOpt.isPresent()) {
            review = existingOpt.get();
            review.setRatingStars(request.ratingStars());
            review.setReviewText(request.reviewText().trim());
            review.setIsVerifiedBuyer(true);
        } else {
            review = MovieReview.builder()
                    .movie(movie)
                    .user(user)
                    .ratingStars(request.ratingStars())
                    .reviewText(request.reviewText().trim())
                    .isVerifiedBuyer(true)
                    .sentimentScore(0.0)
                    .build();
        }

        MovieReview saved = movieReviewRepository.save(review);

        // 4. Update average rating and review count in movies table
        updateMovieRatingStats(movie);

        // Edits keep the review count unchanged, so invalidate both summary cache levels.
        reviewAiSummaryService.evictCache(movieId);
        eventPublisher.publishEvent(new MovieReviewChangedEvent(movieId));

        return toResponseDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public MovieReviewsResponseDTO getMovieReviews(Long movieId, int page, int limit) {
        Movie movie = movieRepository.findById(movieId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim với mã: " + movieId));

        int safePage = Math.max(1, page);
        int safeLimit = Math.max(1, Math.min(50, limit));
        Pageable pageable = PageRequest.of(safePage - 1, safeLimit);

        Page<MovieReview> reviewPage = movieReviewRepository.findByMovieIdOrderByCreatedAtDesc(movieId, pageable);

        // Calculate star distribution 1..5
        Map<Integer, Long> distribution = new HashMap<>();
        for (int i = 1; i <= 5; i++) {
            distribution.put(i, 0L);
        }
        for (Object[] row : movieReviewRepository.countStarDistributionByMovieId(movieId)) {
            if (row != null && row.length >= 2 && row[0] instanceof Number star && row[1] instanceof Number count) {
                distribution.put(star.intValue(), count.longValue());
            }
        }

        MovieReviewSummaryDTO summary = new MovieReviewSummaryDTO(
                movie.getRatingAverage(),
                movie.getReviewCount(),
                distribution
        );

        List<ReviewResponseDTO> dtoList = reviewPage.getContent().stream()
                .map(this::toResponseDTO)
                .toList();

        PageResponse<ReviewResponseDTO> pageResponse = new PageResponse<>(
                dtoList,
                safePage,
                safeLimit,
                reviewPage.getTotalElements(),
                reviewPage.getTotalPages()
        );

        return new MovieReviewsResponseDTO(summary, pageResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public ReviewEligibilityDTO checkReviewEligibility(Long movieId, Long userId) {
        if (!movieRepository.existsById(movieId)) {
            throw new ResourceNotFoundException("Không tìm thấy phim với mã: " + movieId);
        }

        if (userId == null) {
            return new ReviewEligibilityDTO(
                    false,
                    false,
                    false,
                    false,
                    null,
                    "Vui lòng đăng nhập để tham gia đánh giá phim."
            );
        }

        boolean hasCheckedInTicket = ticketRepository.hasCheckedInTicketForMovie(userId, movieId);
        Optional<MovieReview> existingOpt = movieReviewRepository.findByMovieIdAndUserId(movieId, userId);

        if (existingOpt.isPresent()) {
            return new ReviewEligibilityDTO(
                    true,
                    true,
                    hasCheckedInTicket,
                    true,
                    toResponseDTO(existingOpt.get()),
                    "Bạn đã gửi đánh giá cho bộ phim này. Bạn có thể cập nhật lại đánh giá bất cứ lúc nào."
            );
        }

        if (!hasCheckedInTicket) {
            return new ReviewEligibilityDTO(
                    true,
                    false,
                    false,
                    false,
                    null,
                    "Bạn chỉ có thể đánh giá sau khi đã mua vé và hoàn tất thủ tục soát vé tại rạp."
            );
        }

        return new ReviewEligibilityDTO(
                true,
                true,
                true,
                false,
                null,
                "Bạn đủ điều kiện đánh giá phim này vì đã xem phim tại rạp."
        );
    }

    private void updateMovieRatingStats(Movie movie) {
        Object[] stats = movieReviewRepository.calculateAverageAndCount(movie.getId());
        if (stats != null && stats.length >= 2) {
            double avg = stats[0] instanceof Number num ? num.doubleValue() : 0.0;
            int count = stats[1] instanceof Number num ? num.intValue() : 0;
            movie.setRatingAverage(Math.round(avg * 10.0) / 10.0);
            movie.setReviewCount(count);
            movieRepository.save(movie);
        }
    }

    private ReviewResponseDTO toResponseDTO(MovieReview review) {
        String userName = "Khán giả Cinem";
        String avatarUrl = null;
        if (review.getUser() != null) {
            userName = review.getUser().getFullName();
            avatarUrl = review.getUser().getAvatarUrl();
        }

        return new ReviewResponseDTO(
                review.getId(),
                review.getMovie().getId(),
                review.getUser() != null ? review.getUser().getId() : null,
                userName,
                avatarUrl,
                review.getRatingStars(),
                review.getReviewText(),
                review.getIsVerifiedBuyer() != null && review.getIsVerifiedBuyer(),
                review.getSentimentScore(),
                review.getCreatedAt()
        );
    }
}

