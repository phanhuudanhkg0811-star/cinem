package com.example.cinem.engagement.service.impl;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.engagement.dto.*;
import com.example.cinem.engagement.entity.LoyaltyAccount;
import com.example.cinem.engagement.entity.LoyaltyTransaction;
import com.example.cinem.engagement.repository.LoyaltyAccountRepository;
import com.example.cinem.engagement.repository.LoyaltyTransactionRepository;
import com.example.cinem.engagement.service.LoyaltyService;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.repository.CouponRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class LoyaltyServiceImpl implements LoyaltyService {

    private final LoyaltyAccountRepository loyaltyAccountRepository;
    private final LoyaltyTransactionRepository loyaltyTransactionRepository;
    private final UserRepository userRepository;
    private final CouponRepository couponRepository;

    // Predefined reward catalog
    private static final List<RewardOptionDTO> REWARDS = List.of(
            new RewardOptionDTO(
                    "VOUCHER_20K",
                    "Voucher Giảm 20.000đ Vé Phim",
                    "Áp dụng cho đơn vé xem phim từ 60.000đ tại Cinem",
                    20,
                    "FIXED_AMOUNT",
                    20000,
                    60000,
                    "Tiết kiệm"
            ),
            new RewardOptionDTO(
                    "FREE_POPCORN",
                    "Bắp Rang Bơ (Ngọt) Miễn Phí",
                    "01 Bắp rang bơ ngọt vị truyền thống thơm lừng trị giá 55.000đ",
                    50,
                    "FIXED_AMOUNT",
                    55000,
                    0,
                    "Hot"
            ),
            new RewardOptionDTO(
                    "VOUCHER_50K",
                    "Voucher Giảm 50.000đ Combo F&B",
                    "Áp dụng cho combo bắp nước từ 100.000đ khi đặt online",
                    50,
                    "FIXED_AMOUNT",
                    50000,
                    100000,
                    "Phổ biến"
            ),
            new RewardOptionDTO(
                    "FREE_TICKET_2D",
                    "01 Vé Phim 2D Miễn Phí",
                    "Miễn phí 100% vé xem phim 2D tiêu chuẩn mọi khung giờ",
                    100,
                    "FIXED_AMOUNT",
                    100000,
                    0,
                    "VIP"
            )
    );

    @Override
    @Transactional(readOnly = true)
    public LoyaltyProfileResponseDTO getMyLoyaltyProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin tài khoản người dùng"));

        LoyaltyAccount account = loyaltyAccountRepository.findById(userId)
                .orElseGet(() -> LoyaltyAccount.builder()
                        .userId(userId)
                        .currentPoints(0)
                        .membershipTier("SILVER")
                        .updatedAt(Instant.now())
                        .isNewRecord(true)
                        .build());

        String tier = account.getMembershipTier() != null ? account.getMembershipTier().toUpperCase() : "SILVER";
        int points = account.getCurrentPoints() != null ? account.getCurrentPoints() : 0;

        // Calculate progress to next tier
        String nextTier = null;
        int pointsToNext = 0;
        int progressPct = 100;

        if ("SILVER".equals(tier)) {
            nextTier = "GOLD";
            pointsToNext = Math.max(0, 150 - points);
            progressPct = Math.min(100, (int) Math.round((points / 150.0) * 100));
        } else if ("GOLD".equals(tier)) {
            nextTier = "PLATINUM";
            pointsToNext = Math.max(0, 500 - points);
            int range = 500 - 150;
            int earnedInRange = Math.max(0, points - 150);
            progressPct = Math.min(100, (int) Math.round((earnedInRange / (double) range) * 100));
        }

        List<String> benefits = getTierBenefits(tier);

        List<LoyaltyTransaction> txns = loyaltyTransactionRepository.findTop20ByUserIdOrderByTransactionTimeDesc(userId);
        List<LoyaltyTransactionDTO> transactionDTOs = txns.stream()
                .map(t -> new LoyaltyTransactionDTO(
                        t.getTxnId(),
                        t.getPointDelta(),
                        t.getReason(),
                        t.getBookingOrderId(),
                        t.getTransactionTime()
                ))
                .toList();

        return new LoyaltyProfileResponseDTO(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhoneNumber(),
                tier,
                points,
                nextTier,
                pointsToNext,
                progressPct,
                benefits,
                REWARDS,
                transactionDTOs
        );
    }

    @Override
    @Transactional
    public RedeemRewardResponseDTO redeemReward(Long userId, RedeemRewardRequestDTO request) {
        RewardOptionDTO reward = REWARDS.stream()
                .filter(r -> r.id().equalsIgnoreCase(request.rewardId()))
                .findFirst()
                .orElseThrow(() -> new BadRequestException("Phần thưởng không tồn tại hoặc đã hết hạn đổi"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin tài khoản"));

        LoyaltyAccount account = loyaltyAccountRepository.findById(userId)
                .orElseGet(() -> {
                    LoyaltyAccount newAcc = LoyaltyAccount.builder()
                            .userId(userId)
                            .currentPoints(0)
                            .membershipTier("SILVER")
                            .updatedAt(Instant.now())
                            .isNewRecord(true)
                            .build();
                    return loyaltyAccountRepository.save(newAcc);
                });

        int currentPoints = account.getCurrentPoints() != null ? account.getCurrentPoints() : 0;
        if (currentPoints < reward.pointsCost()) {
            throw new BadRequestException("Bạn cần " + reward.pointsCost() + " điểm để đổi ưu đãi này (hiện có: " + currentPoints + " điểm)");
        }

        // Deduct points
        int remainingPoints = currentPoints - reward.pointsCost();
        account.setCurrentPoints(remainingPoints);
        account.setUpdatedAt(Instant.now());
        loyaltyAccountRepository.save(account);

        // Record transaction
        LoyaltyTransaction txn = LoyaltyTransaction.builder()
                .userId(userId)
                .pointDelta(-reward.pointsCost())
                .reason("Đổi ưu đãi: " + reward.title())
                .transactionTime(Instant.now())
                .build();
        loyaltyTransactionRepository.save(txn);

        // Generate unique coupon code
        String randomSuffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        String couponCode = "CNM-" + account.getMembershipTier() + "-" + randomSuffix;
        Instant expiresAt = Instant.now().plus(30, ChronoUnit.DAYS);

        Coupon coupon = Coupon.builder()
                .code(couponCode)
                .userId(userId)
                .description("Mã đổi thưởng Cinem Rewards: " + reward.title())
                .discountType(reward.discountType())
                .discountValue(reward.discountValue())
                .minOrderAmount(reward.minOrderAmount())
                .maxDiscountAmount(reward.discountValue())
                .isActive(true)
                .expiresAt(expiresAt)
                .build();
        couponRepository.save(coupon);

        log.info("User {} redeemed reward {} -> coupon code: {}", userId, reward.id(), couponCode);

        return new RedeemRewardResponseDTO(
                couponCode,
                reward.title(),
                reward.description(),
                reward.pointsCost(),
                remainingPoints,
                expiresAt
        );
    }

    @Override
    @Transactional
    public void accumulatePoints(Long userId, Long bookingOrderId, String orderCode, Integer totalAmount) {
        if (userId == null || totalAmount == null || totalAmount <= 0) {
            return;
        }

        // 5% of order value (1.000 VND = 1 point)
        int pointsEarned = (int) Math.round((totalAmount * 0.05) / 1000.0);
        if (pointsEarned <= 0) {
            return;
        }

        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return;
        }

        LoyaltyAccount account = loyaltyAccountRepository.findById(userId)
                .orElseGet(() -> {
                    LoyaltyAccount newAcc = LoyaltyAccount.builder()
                            .userId(userId)
                            .currentPoints(0)
                            .membershipTier("SILVER")
                            .updatedAt(Instant.now())
                            .isNewRecord(true)
                            .build();
                    return loyaltyAccountRepository.save(newAcc);
                });

        int oldPoints = account.getCurrentPoints() != null ? account.getCurrentPoints() : 0;
        int newPoints = oldPoints + pointsEarned;
        account.setCurrentPoints(newPoints);

        // Automatic tier evaluation (Silver < 150, Gold 150 - 500, Platinum > 500)
        String currentTier = account.getMembershipTier() != null ? account.getMembershipTier() : "SILVER";
        String evaluatedTier = currentTier;
        if (newPoints >= 500) {
            evaluatedTier = "PLATINUM";
        } else if (newPoints >= 150 && !"PLATINUM".equalsIgnoreCase(currentTier)) {
            evaluatedTier = "GOLD";
        }
        account.setMembershipTier(evaluatedTier);
        account.setUpdatedAt(Instant.now());
        loyaltyAccountRepository.save(account);

        // Record accumulation transaction
        LoyaltyTransaction txn = LoyaltyTransaction.builder()
                .userId(userId)
                .bookingOrderId(bookingOrderId)
                .pointDelta(pointsEarned)
                .reason("Tích lũy 5% điểm từ đơn hàng #" + (orderCode != null ? orderCode : bookingOrderId))
                .transactionTime(Instant.now())
                .build();
        loyaltyTransactionRepository.save(txn);

        log.info("User {} accumulated {} points from order #{}. New points: {}, Tier: {}",
                userId, pointsEarned, orderCode, newPoints, evaluatedTier);
    }

    private List<String> getTierBenefits(String tier) {
        if ("PLATINUM".equalsIgnoreCase(tier)) {
            return List.of(
                    "Tích lũy 5% giá trị mọi đơn hàng vé & F&B trực tuyến",
                    "Đặc quyền ưu tiên giữ hàng ghế đẹp nhất phòng chiếu IMAX",
                    "Miễn phí 100% phụ thu ghế VIP & Sweetbox mọi ngày trong tuần",
                    "Tặng 01 combo bắp nước thượng hạng & vé xem phim vào tháng sinh nhật",
                    "Đặc quyền đổi điểm với tỷ lệ quy đổi ưu đãi nhất hệ thống"
            );
        } else if ("GOLD".equalsIgnoreCase(tier)) {
            return List.of(
                    "Tích lũy 5% giá trị mọi đơn hàng vé & F&B trực tuyến",
                    "Miễn phụ thu ghế đôi Sweetbox vào ngày Thứ Tư hàng tuần",
                    "Tặng 01 combo bắp nước lớn vào tháng sinh nhật",
                    "Đặc quyền truy cập sớm các suất chiếu đặc biệt (Sneak Show)"
            );
        } else {
            return List.of(
                    "Tích lũy 5% giá trị mọi đơn hàng vé & F&B trực tuyến",
                    "Tận hưởng ưu đãi đồng giá vé vào Thứ Tư Vui Vẻ",
                    "Tặng bắp rang bơ trong tuần sinh nhật",
                    "Tham gia tích điểm đổi voucher giảm giá và vé 2D miễn phí"
            );
        }
    }
}


