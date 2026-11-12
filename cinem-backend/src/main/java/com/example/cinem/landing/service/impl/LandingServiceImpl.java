package com.example.cinem.landing.service.impl;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.landing.dto.CreateHeroSlideRequest;
import com.example.cinem.landing.dto.LandingHeroSlideDTO;
import com.example.cinem.landing.dto.ReorderHeroSlidesRequest;
import com.example.cinem.landing.dto.UpdateHeroSlideRequest;
import com.example.cinem.landing.entity.LandingHeroSlide;
import com.example.cinem.landing.repository.LandingHeroSlideRepository;
import com.example.cinem.landing.service.LandingService;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.repository.CouponRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class LandingServiceImpl implements LandingService {

    private final LandingHeroSlideRepository slideRepository;
    private final MovieRepository movieRepository;
    private final CouponRepository couponRepository;
    private final AuditLogWriter auditLogWriter;

    @Override
    @Transactional(readOnly = true)
    public List<LandingHeroSlideDTO> getActiveHeroSlides() {
        List<LandingHeroSlide> slides = slideRepository.findByIsActiveTrueOrderByDisplayOrderAscCreatedAtDesc();
        return mapToDtos(slides);
    }

    @Override
    @Transactional(readOnly = true)
    public List<LandingHeroSlideDTO> getAllHeroSlides() {
        List<LandingHeroSlide> slides = slideRepository.findAllByOrderByDisplayOrderAscCreatedAtDesc();
        return mapToDtos(slides);
    }

    @Override
    @Transactional
    public LandingHeroSlideDTO createHeroSlide(CreateHeroSlideRequest request, Long managerId) {
        validateSlideReferences(request.slideType(), request.movieId(), request.couponId());

        LandingHeroSlide slide = LandingHeroSlide.builder()
                .kind(trimOrNull(request.kind()))
                .slideType(request.slideType().trim().toUpperCase(Locale.ROOT))
                .movieId(request.movieId())
                .couponId(request.couponId())
                .customTitle(trimOrNull(request.customTitle()))
                .customSubtitle(trimOrNull(request.customSubtitle()))
                .customDescription(trimOrNull(request.customDescription()))
                .customImageUrl(trimOrNull(request.customImageUrl()))
                .customCtaLabel(trimOrNull(request.customCtaLabel()))
                .customCtaUrl(trimOrNull(request.customCtaUrl()))
                .displayOrder(request.displayOrder() != null ? request.displayOrder() : 0)
                .isActive(request.isActive() != null ? request.isActive() : true)
                .build();

        LandingHeroSlide saved = slideRepository.save(slide);
        recordAudit(managerId, "LANDING_HERO_SLIDE_CREATE", saved.getId(),
                "Created hero slide type=" + saved.getSlideType() + ", order=" + saved.getDisplayOrder());
        return mapToDto(saved);
    }

    @Override
    @Transactional
    public LandingHeroSlideDTO updateHeroSlide(Long id, UpdateHeroSlideRequest request, Long managerId) {
        LandingHeroSlide slide = findSlideOrThrow(id);

        String nextSlideType = request.slideType() != null
                ? request.slideType().trim().toUpperCase(Locale.ROOT)
                : slide.getSlideType();

        Long nextMovieId = request.movieId() != null ? request.movieId() : slide.getMovieId();
        Long nextCouponId = request.couponId() != null ? request.couponId() : slide.getCouponId();

        validateSlideReferences(nextSlideType, nextMovieId, nextCouponId);

        if (request.kind() != null) {
            slide.setKind(trimOrNull(request.kind()));
        }
        slide.setSlideType(nextSlideType);
        slide.setMovieId("MOVIE".equals(nextSlideType) ? nextMovieId : null);
        slide.setCouponId("PROMOTION".equals(nextSlideType) ? nextCouponId : null);

        if (request.customTitle() != null) slide.setCustomTitle(trimOrNull(request.customTitle()));
        if (request.customSubtitle() != null) slide.setCustomSubtitle(trimOrNull(request.customSubtitle()));
        if (request.customDescription() != null) slide.setCustomDescription(trimOrNull(request.customDescription()));
        if (request.customImageUrl() != null) slide.setCustomImageUrl(trimOrNull(request.customImageUrl()));
        if (request.customCtaLabel() != null) slide.setCustomCtaLabel(trimOrNull(request.customCtaLabel()));
        if (request.customCtaUrl() != null) slide.setCustomCtaUrl(trimOrNull(request.customCtaUrl()));
        if (request.displayOrder() != null) slide.setDisplayOrder(request.displayOrder());
        if (request.isActive() != null) slide.setIsActive(request.isActive());

        LandingHeroSlide saved = slideRepository.save(slide);
        recordAudit(managerId, "LANDING_HERO_SLIDE_UPDATE", saved.getId(),
                "Updated hero slide id=" + saved.getId() + ", active=" + saved.getIsActive());
        return mapToDto(saved);
    }

    @Override
    @Transactional
    public void reorderHeroSlides(ReorderHeroSlidesRequest request, Long managerId) {
        if (request.items() == null || request.items().isEmpty()) {
            return;
        }

        Map<Long, Integer> orderMap = request.items().stream()
                .collect(Collectors.toMap(
                        ReorderHeroSlidesRequest.SlideOrderItem::id,
                        ReorderHeroSlidesRequest.SlideOrderItem::displayOrder,
                        (existing, replacement) -> replacement
                ));

        List<LandingHeroSlide> slides = slideRepository.findAllById(orderMap.keySet());
        for (LandingHeroSlide slide : slides) {
            Integer nextOrder = orderMap.get(slide.getId());
            if (nextOrder != null) {
                slide.setDisplayOrder(nextOrder);
            }
        }
        slideRepository.saveAll(slides);
        recordAudit(managerId, "LANDING_HERO_SLIDE_REORDER", null,
                "Reordered " + slides.size() + " hero slides");
    }

    @Override
    @Transactional
    public LandingHeroSlideDTO toggleHeroSlideActive(Long id, Long managerId) {
        LandingHeroSlide slide = findSlideOrThrow(id);
        slide.setIsActive(!Boolean.TRUE.equals(slide.getIsActive()));
        LandingHeroSlide saved = slideRepository.save(slide);
        recordAudit(managerId, "LANDING_HERO_SLIDE_TOGGLE", saved.getId(),
                "Toggled hero slide id=" + saved.getId() + " active=" + saved.getIsActive());
        return mapToDto(saved);
    }

    @Override
    @Transactional
    public void deleteHeroSlide(Long id, Long managerId) {
        LandingHeroSlide slide = findSlideOrThrow(id);
        slideRepository.delete(slide);
        recordAudit(managerId, "LANDING_HERO_SLIDE_DELETE", id,
                "Deleted hero slide id=" + id);
    }

    private LandingHeroSlide findSlideOrThrow(Long id) {
        return slideRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Hero Slide với ID: " + id));
    }

    private void validateSlideReferences(String slideType, Long movieId, Long couponId) {
        if ("MOVIE".equalsIgnoreCase(slideType)) {
            if (movieId == null) {
                throw new BadRequestException("Vui lòng chọn phim cho Slide loại MOVIE.");
            }
            if (!movieRepository.existsById(movieId)) {
                throw new ResourceNotFoundException("Không tìm thấy phim với ID: " + movieId);
            }
        } else if ("PROMOTION".equalsIgnoreCase(slideType)) {
            if (couponId == null) {
                throw new BadRequestException("Vui lòng chọn khuyến mãi/voucher cho Slide loại PROMOTION.");
            }
            if (!couponRepository.existsById(couponId)) {
                throw new ResourceNotFoundException("Không tìm thấy chương trình ưu đãi với ID: " + couponId);
            }
        }
    }

    private List<LandingHeroSlideDTO> mapToDtos(List<LandingHeroSlide> slides) {
        if (slides.isEmpty()) {
            return Collections.emptyList();
        }

        Set<Long> movieIds = slides.stream()
                .filter(s -> "MOVIE".equalsIgnoreCase(s.getSlideType()) && s.getMovieId() != null)
                .map(LandingHeroSlide::getMovieId)
                .collect(Collectors.toSet());

        Set<Long> couponIds = slides.stream()
                .filter(s -> "PROMOTION".equalsIgnoreCase(s.getSlideType()) && s.getCouponId() != null)
                .map(LandingHeroSlide::getCouponId)
                .collect(Collectors.toSet());

        Map<Long, Movie> movieMap = movieIds.isEmpty()
                ? Collections.emptyMap()
                : movieRepository.findAllById(movieIds).stream()
                .collect(Collectors.toMap(Movie::getId, Function.identity()));

        Map<Long, Coupon> couponMap = couponIds.isEmpty()
                ? Collections.emptyMap()
                : couponRepository.findAllById(couponIds).stream()
                .collect(Collectors.toMap(Coupon::getId, Function.identity()));

        return slides.stream()
                .map(s -> toDto(s, movieMap.get(s.getMovieId()), couponMap.get(s.getCouponId())))
                .toList();
    }

    private LandingHeroSlideDTO mapToDto(LandingHeroSlide slide) {
        Movie movie = null;
        if ("MOVIE".equalsIgnoreCase(slide.getSlideType()) && slide.getMovieId() != null) {
            movie = movieRepository.findById(slide.getMovieId()).orElse(null);
        }
        Coupon coupon = null;
        if ("PROMOTION".equalsIgnoreCase(slide.getSlideType()) && slide.getCouponId() != null) {
            coupon = couponRepository.findById(slide.getCouponId()).orElse(null);
        }
        return toDto(slide, movie, coupon);
    }

    private LandingHeroSlideDTO toDto(LandingHeroSlide slide, Movie movie, Coupon coupon) {
        List<String> formats = movie != null && movie.getFormats() != null
                ? new ArrayList<>(movie.getFormats())
                : Collections.emptyList();

        return new LandingHeroSlideDTO(
                slide.getId(),
                slide.getKind(),
                slide.getSlideType(),
                slide.getDisplayOrder(),
                slide.getIsActive(),

                slide.getMovieId(),
                slide.getCouponId(),

                // Movie details
                movie != null ? movie.getTitle() : null,
                movie != null ? movie.getBackdropUrl() : null,
                movie != null ? movie.getPosterUrl() : null,
                movie != null ? movie.getAgeRating() : null,
                movie != null ? movie.getRatingAverage() : null,
                movie != null ? movie.getDurationMinutes() : null,
                movie != null ? movie.getReleaseDate() : null,
                formats,
                movie != null ? movie.getSynopsis() : null,
                movie != null ? movie.getTrailerUrl() : null,
                movie != null && movie.getStatus() != null ? movie.getStatus().name() : null,

                // Coupon details
                coupon != null ? coupon.getCode() : null,
                coupon != null ? (coupon.getCampaignName() != null ? coupon.getCampaignName() : coupon.getCode()) : null,
                coupon != null ? coupon.getDescription() : null,
                coupon != null ? coupon.getDiscountType() : null,
                coupon != null ? coupon.getDiscountValue() : null,
                coupon != null ? coupon.getBannerUrl() : null,
                coupon != null ? coupon.getStartsAt() : null,
                coupon != null ? coupon.getExpiresAt() : null,

                // Custom details
                slide.getCustomTitle(),
                slide.getCustomSubtitle(),
                slide.getCustomDescription(),
                slide.getCustomImageUrl(),
                slide.getCustomCtaLabel(),
                slide.getCustomCtaUrl(),

                slide.getCreatedAt(),
                slide.getUpdatedAt()
        );
    }

    private void recordAudit(Long userId, String action, Long entityId, String summary) {
        try {
            auditLogWriter.record(userId, action, "LANDING", entityId != null ? String.valueOf(entityId) : "HERO_SLIDES", summary);
        } catch (Exception ex) {
            log.warn("Audit log skipped for landing slide {}: {}", entityId, ex.getMessage());
        }
    }

    private String trimOrNull(String value) {
        return value == null || value.trim().isEmpty() ? null : value.trim();
    }
}
