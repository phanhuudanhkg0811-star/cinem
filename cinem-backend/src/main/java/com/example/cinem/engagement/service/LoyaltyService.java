package com.example.cinem.engagement.service;

import com.example.cinem.engagement.dto.LoyaltyProfileResponseDTO;
import com.example.cinem.engagement.dto.RedeemRewardRequestDTO;
import com.example.cinem.engagement.dto.RedeemRewardResponseDTO;

public interface LoyaltyService {

    /**
     * Get loyalty account profile, points, tier roadmap, available rewards, and recent transactions.
     */
    LoyaltyProfileResponseDTO getMyLoyaltyProfile(Long userId);

    /**
     * Redeem available points for a voucher/coupon.
     */
    RedeemRewardResponseDTO redeemReward(Long userId, RedeemRewardRequestDTO request);

    /**
     * Automatically accumulate 5% points from paid booking order and check for tier upgrade.
     */
    void accumulatePoints(Long userId, Long bookingOrderId, String orderCode, Integer totalAmount);
}

