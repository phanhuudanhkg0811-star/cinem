package com.example.cinem.engagement.repository;

import com.example.cinem.engagement.entity.ReviewAiSummary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ReviewAiSummaryRepository extends JpaRepository<ReviewAiSummary, Long> {
    Optional<ReviewAiSummary> findByMovieId(Long movieId);
}
