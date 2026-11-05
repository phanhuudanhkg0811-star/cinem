package com.example.cinem.engagement.entity;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.identity.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(
        name = "movie_reviews",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_user_movie_review", columnNames = {"movie_id", "user_id"})
        }
)
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MovieReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "movie_id", nullable = false)
    private Movie movie;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "rating_stars", nullable = false)
    private Integer ratingStars;

    @Column(name = "review_text", columnDefinition = "TEXT")
    private String reviewText;

    @Column(name = "is_verified_buyer", nullable = false)
    @Builder.Default
    private Boolean isVerifiedBuyer = false;

    @Column(name = "sentiment_score")
    @Builder.Default
    private Double sentimentScore = 0.0;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}

