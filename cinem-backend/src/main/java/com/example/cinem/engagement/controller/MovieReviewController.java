package com.example.cinem.engagement.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.engagement.dto.CreateReviewRequest;
import com.example.cinem.engagement.dto.MovieReviewsResponseDTO;
import com.example.cinem.engagement.dto.ReviewAiSummaryDTO;
import com.example.cinem.engagement.dto.ReviewEligibilityDTO;
import com.example.cinem.engagement.dto.ReviewResponseDTO;
import com.example.cinem.engagement.service.MovieReviewService;
import com.example.cinem.engagement.service.ReviewAiSummaryService;
import com.example.cinem.identity.entity.Role;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/movies/{movieId}/reviews")
@RequiredArgsConstructor
public class MovieReviewController {

    private final MovieReviewService movieReviewService;
    private final ReviewAiSummaryService reviewAiSummaryService;

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ReviewResponseDTO>> submitReview(
            @PathVariable Long movieId,
            @AuthenticationPrincipal UserPrincipal currentUser,
            @Valid @RequestBody CreateReviewRequest request
    ) {
        ReviewResponseDTO response = movieReviewService.submitReview(movieId, currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Gửi đánh giá thành công! Cảm ơn bạn đã đóng góp ý kiến cho Cinem.", response));
    }

    @DeleteMapping("/{reviewId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> deleteReview(
            @PathVariable Long movieId,
            @PathVariable Long reviewId,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        boolean isAdmin = currentUser.getRole() == Role.ROLE_ADMIN;
        movieReviewService.deleteReview(movieId, reviewId, currentUser.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.ok("Đã xoá đánh giá.", null));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<MovieReviewsResponseDTO>> getMovieReviews(
            @PathVariable Long movieId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int limit
    ) {
        MovieReviewsResponseDTO response = movieReviewService.getMovieReviews(movieId, page, limit);
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách đánh giá thành công.", response));
    }

    @GetMapping("/eligibility")
    public ResponseEntity<ApiResponse<ReviewEligibilityDTO>> checkEligibility(
            @PathVariable Long movieId,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        Long userId = (currentUser != null) ? currentUser.getId() : null;
        ReviewEligibilityDTO response = movieReviewService.checkReviewEligibility(movieId, userId);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @GetMapping("/ai-summary")
    public ResponseEntity<ApiResponse<ReviewAiSummaryDTO>> getAiReviewSummary(
            @PathVariable Long movieId,
            @RequestParam(defaultValue = "false") boolean refresh
    ) {
        ReviewAiSummaryDTO response = reviewAiSummaryService.getOrGenerateSummary(movieId, refresh);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }
}

