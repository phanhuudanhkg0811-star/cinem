package com.example.cinem.engagement.service;

import com.example.cinem.engagement.dto.CreateReviewRequest;
import com.example.cinem.engagement.dto.MovieReviewsResponseDTO;
import com.example.cinem.engagement.dto.ReviewEligibilityDTO;
import com.example.cinem.engagement.dto.ReviewResponseDTO;

public interface MovieReviewService {

    ReviewResponseDTO submitReview(Long movieId, Long userId, CreateReviewRequest request);

    MovieReviewsResponseDTO getMovieReviews(Long movieId, int page, int limit);

    ReviewEligibilityDTO checkReviewEligibility(Long movieId, Long userId);

    /**
     * Delete a review and recompute the movie's rating average and review count.
     * The author can delete their own review; an admin can delete any review.
     */
    void deleteReview(Long movieId, Long reviewId, Long userId, boolean isAdmin);
}

