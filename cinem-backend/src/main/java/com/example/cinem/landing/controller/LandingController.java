package com.example.cinem.landing.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import com.example.cinem.landing.dto.CreateHeroSlideRequest;
import com.example.cinem.landing.dto.LandingHeroSlideDTO;
import com.example.cinem.landing.dto.ReorderHeroSlidesRequest;
import com.example.cinem.landing.dto.UpdateHeroSlideRequest;
import com.example.cinem.landing.service.LandingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class LandingController {

    private final LandingService landingService;

    // Public Endpoint for Homepage Hero Slider
    @GetMapping("/v1/landing/hero-slides")
    public ResponseEntity<ApiResponse<List<LandingHeroSlideDTO>>> getActiveHeroSlides() {
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách slide hero trang chủ thành công.",
                landingService.getActiveHeroSlides()));
    }

    // Admin Endpoints for Managing Hero Slides
    @GetMapping("/v1/admin/landing/slides")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<List<LandingHeroSlideDTO>>> getAllHeroSlides() {
        return ResponseEntity.ok(ApiResponse.ok("Lấy toàn bộ slide hero thành công.",
                landingService.getAllHeroSlides()));
    }

    @PostMapping("/v1/admin/landing/slides")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<LandingHeroSlideDTO>> createHeroSlide(
            @Valid @RequestBody CreateHeroSlideRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo slide hero thành công.",
                        landingService.createHeroSlide(request, managerId)));
    }

    @PutMapping("/v1/admin/landing/slides/{id}")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<LandingHeroSlideDTO>> updateHeroSlide(
            @PathVariable Long id,
            @Valid @RequestBody UpdateHeroSlideRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật slide hero thành công.",
                landingService.updateHeroSlide(id, request, managerId)));
    }

    @PatchMapping("/v1/admin/landing/slides/reorder")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<Void>> reorderHeroSlides(
            @Valid @RequestBody ReorderHeroSlidesRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        landingService.reorderHeroSlides(request, managerId);
        return ResponseEntity.ok(ApiResponse.ok("Sắp xếp thứ tự slide hero thành công.", null));
    }

    @PatchMapping("/v1/admin/landing/slides/{id}/toggle-active")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<LandingHeroSlideDTO>> toggleHeroSlideActive(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(ApiResponse.ok("Thay đổi trạng thái slide hero thành công.",
                landingService.toggleHeroSlideActive(id, managerId)));
    }

    @DeleteMapping("/v1/admin/landing/slides/{id}")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<Void>> deleteHeroSlide(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        landingService.deleteHeroSlide(id, managerId);
        return ResponseEntity.ok(ApiResponse.ok("Xóa slide hero thành công.", null));
    }
}
