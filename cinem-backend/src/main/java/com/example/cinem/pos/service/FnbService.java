package com.example.cinem.pos.service;

import com.example.cinem.pos.dto.*;

import java.util.List;

public interface FnbService {

    List<FnbItemResponse> getAvailableItems();

    ApplyCouponResponse validateCoupon(ApplyCouponRequest request);

    List<CouponResponse> getAvailableCoupons(Long userId);

    FnbOrderResponse createFnbOrder(CreateFnbOrderRequest request, Long currentUserId);

    FnbOrderResponse getOrderByCode(String posReceiptCode);
}

