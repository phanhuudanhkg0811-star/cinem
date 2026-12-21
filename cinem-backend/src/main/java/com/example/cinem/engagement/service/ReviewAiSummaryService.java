package com.example.cinem.engagement.service;

import com.example.cinem.engagement.dto.ReviewAiSummaryDTO;

public interface ReviewAiSummaryService {
    ReviewAiSummaryDTO getOrGenerateSummary(Long movieId, boolean forceRefresh);

    void evictCache(Long movieId);
}
