package com.example.cinem.engagement.service;

import com.example.cinem.engagement.dto.CreateReviewRequest;
import com.example.cinem.engagement.dto.MovieReviewsResponseDTO;
import com.example.cinem.engagement.dto.ReviewEligibilityDTO;
import com.example.cinem.engagement.dto.ReviewResponseDTO;

public interface MovieReviewService {

    ReviewResponseDTO submitReview(Long movieId, Long userId, CreateReviewRequest request);

    MovieReviewsResponseDTO getMovieReviews(Long movieId, int page, int limit);

    ReviewEligibilityDTO checkReviewEligibility(Long movieId, Long userId);
}

