package com.example.cinem.revenue.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.revenue.dto.PromotionCampaignDTO;
import com.example.cinem.revenue.service.PromotionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/v1/promotions")
@RequiredArgsConstructor
public class PublicPromotionController {

    private final PromotionService promotionService;

    @GetMapping("/landing")
    public ResponseEntity<ApiResponse<List<PromotionCampaignDTO>>> getLandingPromotions() {
        List<PromotionCampaignDTO> promotions = promotionService.getLandingPromotions();
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách khuyến mãi trang chủ thành công.", promotions));
    }
}
