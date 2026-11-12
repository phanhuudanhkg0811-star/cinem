package com.example.cinem.landing.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(name = "landing_hero_slides")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LandingHeroSlide {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 100)
    private String kind;

    @Column(name = "slide_type", nullable = false, length = 20)
    private String slideType; // MOVIE, PROMOTION, CUSTOM

    @Column(name = "movie_id")
    private Long movieId;

    @Column(name = "coupon_id")
    private Long couponId;

    @Column(name = "custom_title", length = 200)
    private String customTitle;

    @Column(name = "custom_subtitle", length = 200)
    private String customSubtitle;

    @Column(name = "custom_description", columnDefinition = "TEXT")
    private String customDescription;

    @Column(name = "custom_image_url", length = 500)
    private String customImageUrl;

    @Column(name = "custom_cta_label", length = 100)
    private String customCtaLabel;

    @Column(name = "custom_cta_url", length = 255)
    private String customCtaUrl;

    @Column(name = "display_order", nullable = false)
    @Builder.Default
    private Integer displayOrder = 0;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private Instant updatedAt;
}
