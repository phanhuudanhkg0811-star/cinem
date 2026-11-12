package com.example.cinem.landing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;
import com.example.cinem.landing.dto.CreateHeroSlideRequest;
import com.example.cinem.landing.dto.LandingHeroSlideDTO;
import com.example.cinem.landing.dto.ReorderHeroSlidesRequest;
import com.example.cinem.landing.dto.UpdateHeroSlideRequest;
import com.example.cinem.landing.service.LandingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LandingControllerTest {

    @Mock
    private LandingService landingService;

    private LandingController controller;
    private UserPrincipal adminPrincipal;

    @BeforeEach
    void setUp() {
        controller = new LandingController(landingService);
        adminPrincipal = UserPrincipal.builder()
                .id(1L)
                .email("admin@cinem.vn")
                .role(Role.ROLE_ADMIN)
                .status(UserStatus.ACTIVE)
                .build();
    }

    @Test
    void getActiveHeroSlides_callsService() {
        LandingHeroSlideDTO slide = new LandingHeroSlideDTO(
                1L, "Hot", "MOVIE", 1, true,
                10L, null, "Dune 2", "https://img.com/dune.jpg", "https://img.com/poster.jpg",
                "T16", 8.8, 166, null, List.of("IMAX"), "Synopsis", "yt123", "NOW_SHOWING",
                null, null, null, null, null, null, null, null,
                null, null, null, null, null, null,
                null, null
        );
        when(landingService.getActiveHeroSlides()).thenReturn(List.of(slide));

        ResponseEntity<ApiResponse<List<LandingHeroSlideDTO>>> response = controller.getActiveHeroSlides();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody().data()).hasSize(1);
        assertThat(response.getBody().data().get(0).movieTitle()).isEqualTo("Dune 2");
    }

    @Test
    void createHeroSlide_delegatesToService() {
        CreateHeroSlideRequest req = new CreateHeroSlideRequest(
                "Ưu đãi", "PROMOTION", null, 5L, null, null, null, null, null, null, 1, true
        );
        LandingHeroSlideDTO created = new LandingHeroSlideDTO(
                2L, "Ưu đãi", "PROMOTION", 1, true,
                null, 5L, null, null, null, null, null, null, null, null, null, null, null,
                "PROMO50", "Ưu đãi 50k", "Desc", "FIXED_AMOUNT", 50000, "https://banner.jpg", null, null,
                null, null, null, null, null, null,
                null, null
        );
        when(landingService.createHeroSlide(req, 1L)).thenReturn(created);

        ResponseEntity<ApiResponse<LandingHeroSlideDTO>> res = controller.createHeroSlide(req, adminPrincipal);

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(res.getBody().data().couponCode()).isEqualTo("PROMO50");
    }

    @Test
    void reorderAndToggleAndAdminEndpoints_workAsExpected() {
        ReorderHeroSlidesRequest reorderReq = new ReorderHeroSlidesRequest(List.of(
                new ReorderHeroSlidesRequest.SlideOrderItem(1L, 2)
        ));
        ResponseEntity<ApiResponse<Void>> reorderRes = controller.reorderHeroSlides(reorderReq, adminPrincipal);
        assertThat(reorderRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(landingService).reorderHeroSlides(reorderReq, 1L);

        when(landingService.toggleHeroSlideActive(1L, 1L)).thenReturn(null);
        ResponseEntity<ApiResponse<LandingHeroSlideDTO>> toggleRes = controller.toggleHeroSlideActive(1L, adminPrincipal);
        assertThat(toggleRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(landingService).toggleHeroSlideActive(1L, 1L);

        ResponseEntity<ApiResponse<Void>> deleteRes = controller.deleteHeroSlide(1L, adminPrincipal);
        assertThat(deleteRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(landingService).deleteHeroSlide(1L, 1L);
    }
}
