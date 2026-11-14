package com.example.cinem.landing.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record LandingHeroSlideDTO(
        Long id,
        String kind,
        String slideType,
        Integer displayOrder,
        Boolean isActive,

        // Specific IDs
        Long movieId,
        Long couponId,

        // Resolved Movie Fields (if slideType == 'MOVIE')
        String movieTitle,
        String movieBackdrop,
        String moviePoster,
        String movieAge,
        Double movieRating,
        Integer movieDuration,
        LocalDate movieRelease,
        List<String> movieFormats,
        String movieSynopsis,
        String movieTrailerUrl,
        String movieStatus,

        // Resolved Coupon/Promotion Fields (if slideType == 'PROMOTION')
        String couponCode,
        String couponTitle,
        String couponDesc,
        String couponDiscountType,
        Integer couponDiscountValue,
        String couponBannerUrl,
        Instant couponStartsAt,
        Instant couponExpiresAt,

        // Custom Slide Fields (if slideType == 'CUSTOM')
        String customTitle,
        String customSubtitle,
        String customDescription,
        String customImageUrl,
        String customCtaLabel,
        String customCtaUrl,

        Instant createdAt,
        Instant updatedAt
) {
}
