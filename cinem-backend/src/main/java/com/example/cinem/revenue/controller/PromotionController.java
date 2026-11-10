package com.example.cinem.revenue.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import com.example.cinem.revenue.dto.DeactivatePromotionRequest;
import com.example.cinem.revenue.dto.PromotionCampaignDTO;
import com.example.cinem.revenue.dto.PromotionCampaignRequest;
import com.example.cinem.revenue.dto.PromotionCampaignSummaryDTO;
import com.example.cinem.revenue.service.PromotionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/admin/promotions")
@RequiredArgsConstructor
public class PromotionController {

    private final PromotionService promotionService;

    @GetMapping
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PromotionCampaignSummaryDTO>> listCampaigns(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String channel) {
        return ResponseEntity.ok(ApiResponse.ok(promotionService.listCampaigns(status, search, channel)));
    }

    @PostMapping
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PromotionCampaignDTO>> createCampaign(
            @Valid @RequestBody PromotionCampaignRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Kích hoạt chiến dịch khuyến mãi thành công.",
                        promotionService.createCampaign(request, managerId)));
    }

    @PutMapping("/{id}")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PromotionCampaignDTO>> updateCampaign(
            @PathVariable Long id,
            @Valid @RequestBody PromotionCampaignRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật chiến dịch khuyến mãi thành công.",
                promotionService.updateCampaign(id, request, managerId)));
    }

    @PatchMapping("/{id}/deactivate")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PromotionCampaignDTO>> deactivateCampaign(
            @PathVariable Long id,
            @Valid @RequestBody DeactivatePromotionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(ApiResponse.ok("Đã tạm ngưng chiến dịch khuyến mãi.",
                promotionService.deactivateCampaign(id, request.reason(), managerId)));
    }

    @PatchMapping("/{id}/activate")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PromotionCampaignDTO>> activateCampaign(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(ApiResponse.ok("Đã kích hoạt lại chiến dịch khuyến mãi.",
                promotionService.activateCampaign(id, managerId)));
    }
}

