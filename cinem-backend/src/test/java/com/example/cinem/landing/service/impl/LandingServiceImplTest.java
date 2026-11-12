package com.example.cinem.landing.service.impl;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.landing.dto.CreateHeroSlideRequest;
import com.example.cinem.landing.dto.LandingHeroSlideDTO;
import com.example.cinem.landing.dto.ReorderHeroSlidesRequest;
import com.example.cinem.landing.entity.LandingHeroSlide;
import com.example.cinem.landing.repository.LandingHeroSlideRepository;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.repository.CouponRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LandingServiceImplTest {

    @Mock
    private LandingHeroSlideRepository slideRepository;

    @Mock
    private MovieRepository movieRepository;

    @Mock
    private CouponRepository couponRepository;

    @Mock
    private AuditLogWriter auditLogWriter;

    private LandingServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new LandingServiceImpl(slideRepository, movieRepository, couponRepository, auditLogWriter);
    }

    @Test
    void getActiveHeroSlides_resolvesMovieAndPromotionDetails() {
        LandingHeroSlide movieSlide = LandingHeroSlide.builder()
                .id(1L)
                .kind("Phim hot nhất tuần")
                .slideType("MOVIE")
                .movieId(10L)
                .displayOrder(1)
                .isActive(true)
                .build();

        LandingHeroSlide promoSlide = LandingHeroSlide.builder()
                .id(2L)
                .kind("Ưu đãi Giáng sinh")
                .slideType("PROMOTION")
                .couponId(20L)
                .displayOrder(2)
                .isActive(true)
                .build();

        when(slideRepository.findByIsActiveTrueOrderByDisplayOrderAscCreatedAtDesc())
                .thenReturn(List.of(movieSlide, promoSlide));

        Movie movie = Movie.builder()
                .id(10L)
                .title("Avatar 3")
                .backdropUrl("https://img.com/avatar.jpg")
                .formats(Set.of("IMAX", "2D"))
                .durationMinutes(180)
                .build();
        when(movieRepository.findAllById(any())).thenReturn(List.of(movie));

        Coupon coupon = Coupon.builder()
                .id(20L)
                .code("XMAS30")
                .campaignName("Ưu đãi Giáng sinh 30%")
                .discountType("PERCENTAGE")
                .discountValue(30)
                .bannerUrl("https://img.com/xmas.jpg")
                .build();
        when(couponRepository.findAllById(any())).thenReturn(List.of(coupon));

        List<LandingHeroSlideDTO> result = service.getActiveHeroSlides();

        assertThat(result).hasSize(2);
        assertThat(result.get(0).movieTitle()).isEqualTo("Avatar 3");
        assertThat(result.get(0).movieFormats()).contains("IMAX");
        assertThat(result.get(1).couponCode()).isEqualTo("XMAS30");
        assertThat(result.get(1).couponDiscountValue()).isEqualTo(30);
    }

    @Test
    void createHeroSlide_validatesMovieAndCouponReferences() {
        CreateHeroSlideRequest invalidMovieReq = new CreateHeroSlideRequest(
                "Phim", "MOVIE", null, null, null, null, null, null, null, null, 1, true
        );
        assertThatThrownBy(() -> service.createHeroSlide(invalidMovieReq, 1L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Vui lòng chọn phim");

        CreateHeroSlideRequest invalidPromoReq = new CreateHeroSlideRequest(
                "Ưu đãi", "PROMOTION", null, null, null, null, null, null, null, null, 1, true
        );
        assertThatThrownBy(() -> service.createHeroSlide(invalidPromoReq, 1L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Vui lòng chọn khuyến mãi");
    }

    @Test
    void reorderHeroSlides_updatesDisplayOrder() {
        LandingHeroSlide s1 = LandingHeroSlide.builder().id(1L).displayOrder(1).build();
        LandingHeroSlide s2 = LandingHeroSlide.builder().id(2L).displayOrder(2).build();

        when(slideRepository.findAllById(any())).thenReturn(List.of(s1, s2));

        ReorderHeroSlidesRequest req = new ReorderHeroSlidesRequest(List.of(
                new ReorderHeroSlidesRequest.SlideOrderItem(1L, 2),
                new ReorderHeroSlidesRequest.SlideOrderItem(2L, 1)
        ));

        service.reorderHeroSlides(req, 1L);

        assertThat(s1.getDisplayOrder()).isEqualTo(2);
        assertThat(s2.getDisplayOrder()).isEqualTo(1);
        verify(slideRepository).saveAll(any());
    }

    @Test
    void toggleHeroSlideActive_invertsActiveStatus() {
        LandingHeroSlide slide = LandingHeroSlide.builder().id(1L).isActive(true).build();
        when(slideRepository.findById(1L)).thenReturn(Optional.of(slide));
        when(slideRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        LandingHeroSlideDTO toggled = service.toggleHeroSlideActive(1L, 1L);

        assertThat(toggled.isActive()).isFalse();
    }
}
