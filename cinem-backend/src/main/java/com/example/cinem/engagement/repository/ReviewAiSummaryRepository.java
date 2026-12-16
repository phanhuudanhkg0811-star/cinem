package com.example.cinem.engagement.repository;

import com.example.cinem.engagement.entity.ReviewAiSummary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface ReviewAiSummaryRepository extends JpaRepository<ReviewAiSummary, Long> {
    Optional<ReviewAiSummary> findByMovieId(Long movieId);

    @Modifying
    @Query("delete from ReviewAiSummary s where s.movieId = :movieId")
    void deleteByMovieId(Long movieId);
}
