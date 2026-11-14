package com.example.cinem.engagement.dto;

import java.time.Instant;
import java.util.List;

public record ReviewAiSummaryDTO(
    Long movieId,
    String consensus,
    List<String> pros,
    List<String> cons,
    double sentimentScore,
    int totalAnalyzedReviews,
    boolean generatedByAi,
    Instant lastUpdated
) {
}
