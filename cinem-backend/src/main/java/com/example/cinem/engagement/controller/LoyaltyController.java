package com.example.cinem.engagement.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.engagement.dto.LoyaltyProfileResponseDTO;
import com.example.cinem.engagement.dto.RedeemRewardRequestDTO;
import com.example.cinem.engagement.dto.RedeemRewardResponseDTO;
import com.example.cinem.engagement.service.LoyaltyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/loyalty")
@RequiredArgsConstructor
public class LoyaltyController {

    private final LoyaltyService loyaltyService;

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<LoyaltyProfileResponseDTO>> getMyLoyaltyProfile(
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        LoyaltyProfileResponseDTO profile = loyaltyService.getMyLoyaltyProfile(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.ok("Lấy thông tin hội viên Cinem Rewards thành công.", profile));
    }

    @PostMapping("/redeem")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<RedeemRewardResponseDTO>> redeemReward(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @Valid @RequestBody RedeemRewardRequestDTO request
    ) {
        RedeemRewardResponseDTO response = loyaltyService.redeemReward(currentUser.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Đổi ưu đãi thành công! Mã giảm giá đã được lưu vào ví voucher của bạn.", response));
    }
}

