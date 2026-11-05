package com.example.cinem.engagement.dto;

import com.example.cinem.catalog.dto.PageResponse;

public record MovieReviewsResponseDTO(
        MovieReviewSummaryDTO summary,
        PageResponse<ReviewResponseDTO> reviews
) {
}

