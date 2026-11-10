package com.example.cinem.engagement.repository;

import com.example.cinem.engagement.entity.MovieReview;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MovieReviewRepository extends JpaRepository<MovieReview, Long> {

    Page<MovieReview> findByMovieIdOrderByCreatedAtDesc(Long movieId, Pageable pageable);

    Optional<MovieReview> findByMovieIdAndUserId(Long movieId, Long userId);

    boolean existsByMovieIdAndUserId(Long movieId, Long userId);

    @Query(value = """
        SELECT r.rating_stars, COUNT(r.id)
        FROM movie_reviews r
        WHERE r.movie_id = :movieId
        GROUP BY r.rating_stars
    """, nativeQuery = true)
    List<Object[]> countStarDistributionByMovieId(@Param("movieId") Long movieId);

    @Query(value = """
        SELECT COALESCE(ROUND(AVG(r.rating_stars)::numeric, 2), 0.0), COUNT(r.id)
        FROM movie_reviews r
        WHERE r.movie_id = :movieId
    """, nativeQuery = true)
    Object[] calculateAverageAndCount(@Param("movieId") Long movieId);
}

