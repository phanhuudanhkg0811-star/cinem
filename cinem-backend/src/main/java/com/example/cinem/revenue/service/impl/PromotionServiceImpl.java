package com.example.cinem.revenue.service.impl;

import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.repository.CouponRepository;
import com.example.cinem.pos.service.CouponPolicyHelper;
import com.example.cinem.revenue.dto.PromotionCampaignDTO;
import com.example.cinem.revenue.dto.PromotionCampaignRequest;
import com.example.cinem.revenue.dto.PromotionCampaignSummaryDTO;
import com.example.cinem.revenue.service.PromotionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PromotionServiceImpl implements PromotionService {

    private static final Set<String> VALID_CHANNELS = Set.of(
            CouponPolicyHelper.CHANNEL_ALL,
            CouponPolicyHelper.CHANNEL_WEB_BOOKING,
            CouponPolicyHelper.CHANNEL_CONCESSION_POS
    );

    private final CouponRepository couponRepository;
    private final AuditLogWriter auditLogWriter;

    @Override
    @Transactional(readOnly = true)
    public PromotionCampaignSummaryDTO listCampaigns(String status, String search, String channel) {
        Instant now = Instant.now();
        List<PromotionCampaignDTO> all = couponRepository.findByUserIdIsNullOrderByCreatedAtDesc()
                .stream()
                .map(c -> toDto(c, now))
                .toList();

        long activeCount = all.stream().filter(c -> CouponPolicyHelper.STATUS_ACTIVE.equals(c.status())).count();
        long scheduledCount = all.stream().filter(c -> CouponPolicyHelper.STATUS_SCHEDULED.equals(c.status())).count();
        long exhaustedCount = all.stream().filter(c -> CouponPolicyHelper.STATUS_EXHAUSTED.equals(c.status())).count();
        long expiredCount = all.stream().filter(c -> CouponPolicyHelper.STATUS_EXPIRED.equals(c.status())).count();
        long deactivatedCount = all.stream().filter(c -> CouponPolicyHelper.STATUS_DEACTIVATED.equals(c.status())).count();
        long totalRedemptions = all.stream().mapToLong(c -> c.usedCount() != null ? c.usedCount() : 0).sum();

        String normalizedStatus = status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)
                ? status.trim().toUpperCase(Locale.ROOT)
                : null;
        String normalizedSearch = search != null && !search.isBlank()
                ? search.trim().toLowerCase(Locale.ROOT)
                : null;
        String normalizedChannel = channel != null && !channel.isBlank() && !"ALL".equalsIgnoreCase(channel)
                ? channel.trim().toUpperCase(Locale.ROOT)
                : null;

        List<PromotionCampaignDTO> filtered = all.stream()
                .filter(c -> normalizedStatus == null || normalizedStatus.equals(c.status()))
                .filter(c -> normalizedSearch == null
                        || (c.code() != null && c.code().toLowerCase(Locale.ROOT).contains(normalizedSearch))
                        || (c.campaignName() != null && c.campaignName().toLowerCase(Locale.ROOT).contains(normalizedSearch)))
                .filter(c -> normalizedChannel == null
                        || CouponPolicyHelper.CHANNEL_ALL.equalsIgnoreCase(c.applicableChannels())
                        || (c.applicableChannels() != null && c.applicableChannels().toUpperCase(Locale.ROOT).contains(normalizedChannel)))
                .toList();

        return new PromotionCampaignSummaryDTO(
                all.size(),
                activeCount,
                scheduledCount,
                exhaustedCount,
                expiredCount,
                deactivatedCount,
                totalRedemptions,
                filtered
        );
    }

    @Override
    @Transactional
    public PromotionCampaignDTO createCampaign(PromotionCampaignRequest request, Long managerId) {
        String code = normalizeCode(request.code());
        if (couponRepository.existsByCodeIgnoreCase(code)) {
            throw new ConflictException("Mã voucher '" + code + "' đã tồn tại. Vui lòng nhập mã duy nhất.");
        }

        Instant now = Instant.now();
        ValidatedCampaignParams params = validateCampaignParams(request, 0, true, now);
        String initialStatus = resolveInitialStatus(params.startsAt(), params.expiresAt(), params.usageLimit(), 0, now);

        Coupon coupon = Coupon.builder()
                .campaignName(request.campaignName().trim())
                .code(code)
                .description(trimOrNull(request.description()))
                .discountType(params.discountType())
                .discountValue(request.discountValue())
                .minOrderAmount(params.minOrderAmount())
                .maxDiscountAmount(params.maxDiscountAmount())
                .startsAt(params.startsAt())
                .expiresAt(params.expiresAt())
                .usageLimit(request.usageLimit())
                .usedCount(0)
                .applicableChannels(params.channels())
                .bannerUrl(trimOrNull(request.bannerUrl()))
                .isFeaturedHero(request.isFeaturedHero() != null ? request.isFeaturedHero() : false)
                .displayOrder(request.displayOrder() != null ? request.displayOrder() : 0)
                .status(initialStatus)
                .isActive(!CouponPolicyHelper.STATUS_DEACTIVATED.equals(initialStatus))
                .build();

        Coupon saved = couponRepository.save(coupon);
        recordAudit(managerId, "PROMOTION_CREATE", saved.getId(),
                "Created campaign " + saved.getCode() + " [" + initialStatus + "]");
        log.info("Created promotion campaign {} (code={}) by managerId={}", saved.getId(), saved.getCode(), managerId);
        return toDto(saved, now);
    }

    @Override
    @Transactional
    public PromotionCampaignDTO updateCampaign(Long id, PromotionCampaignRequest request, Long managerId) {
        Coupon coupon = findCampaignOrThrow(id);
        String newCode = normalizeCode(request.code());
        if (couponRepository.existsByCodeIgnoreCaseAndIdNot(newCode, id)) {
            throw new ConflictException("Mã voucher '" + newCode + "' đã tồn tại. Vui lòng nhập mã duy nhất.");
        }

        Instant now = Instant.now();
        int usedCount = coupon.getUsedCount() != null ? coupon.getUsedCount() : 0;
        ValidatedCampaignParams params = validateCampaignParams(request, usedCount, false, now);

        String prevState = coupon.getStatus();
        coupon.setCampaignName(request.campaignName().trim());
        coupon.setCode(newCode);
        coupon.setDescription(trimOrNull(request.description()));
        coupon.setDiscountType(params.discountType());
        coupon.setDiscountValue(request.discountValue());
        coupon.setMinOrderAmount(params.minOrderAmount());
        coupon.setMaxDiscountAmount(params.maxDiscountAmount());
        coupon.setStartsAt(params.startsAt());
        coupon.setExpiresAt(params.expiresAt());
        coupon.setUsageLimit(request.usageLimit());
        coupon.setApplicableChannels(params.channels());
        coupon.setBannerUrl(trimOrNull(request.bannerUrl()));
        if (request.isFeaturedHero() != null) {
            coupon.setIsFeaturedHero(request.isFeaturedHero());
        }
        if (request.displayOrder() != null) {
            coupon.setDisplayOrder(request.displayOrder());
        }

        // Keep DEACTIVATED status if suspended by manager; otherwise recompute from new schedule & quota
        if (!CouponPolicyHelper.STATUS_DEACTIVATED.equalsIgnoreCase(prevState)) {
            String nextStatus = resolveInitialStatus(
                    params.startsAt(), params.expiresAt(), request.usageLimit(), usedCount, now);
            coupon.setStatus(nextStatus);
            coupon.setIsActive(!CouponPolicyHelper.STATUS_EXHAUSTED.equals(nextStatus));
        }

        Coupon saved = couponRepository.save(coupon);
        recordAudit(managerId, "PROMOTION_UPDATE", saved.getId(),
                "Updated campaign " + saved.getCode() + " (prevStatus=" + prevState + ", nextStatus=" + saved.getStatus() + ")");
        return toDto(saved, now);
    }

    @Override
    @Transactional
    public PromotionCampaignDTO deactivateCampaign(Long id, String reason, Long managerId) {
        Coupon coupon = findCampaignOrThrow(id);
        String trimmedReason = reason != null ? reason.trim() : "";
        if (trimmedReason.isEmpty()) {
            throw new BadRequestException("Vui lòng nhập lý do tạm ngưng chiến dịch.");
        }

        Instant now = Instant.now();
        String prevStatus = CouponPolicyHelper.computeEffectiveStatus(coupon, now);
        coupon.setStatus(CouponPolicyHelper.STATUS_DEACTIVATED);
        coupon.setIsActive(false);
        coupon.setDeactivationReason(trimmedReason);
        coupon.setDeactivatedAt(now);
        coupon.setDeactivatedBy(managerId);

        Coupon saved = couponRepository.save(coupon);
        recordAudit(managerId, "PROMOTION_DEACTIVATE", saved.getId(),
                "Deactivated " + saved.getCode() + " from " + prevStatus + ": " + trimmedReason);
        log.info("Deactivated promotion campaign {} by managerId={}: {}", saved.getCode(), managerId, trimmedReason);
        return toDto(saved, now);
    }

    @Override
    @Transactional
    public PromotionCampaignDTO activateCampaign(Long id, Long managerId) {
        Coupon coupon = findCampaignOrThrow(id);
        Instant now = Instant.now();

        int usedCount = coupon.getUsedCount() != null ? coupon.getUsedCount() : 0;
        if (coupon.getUsageLimit() != null && usedCount >= coupon.getUsageLimit()) {
            throw new BadRequestException("Chiến dịch đã đạt giới hạn lượt sử dụng. Vui lòng tăng quota trước khi kích hoạt lại.");
        }
        if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(now)) {
            throw new BadRequestException("Chiến dịch đã quá hạn kết thúc. Vui lòng gia hạn thời gian trước khi kích hoạt lại.");
        }

        String nextStatus = (coupon.getStartsAt() != null && coupon.getStartsAt().isAfter(now))
                ? CouponPolicyHelper.STATUS_SCHEDULED
                : CouponPolicyHelper.STATUS_ACTIVE;

        coupon.setStatus(nextStatus);
        coupon.setIsActive(true);
        coupon.setDeactivationReason(null);
        coupon.setDeactivatedAt(null);
        coupon.setDeactivatedBy(null);

        Coupon saved = couponRepository.save(coupon);
        recordAudit(managerId, "PROMOTION_ACTIVATE", saved.getId(),
                "Reactivated campaign " + saved.getCode() + " -> " + nextStatus);
        return toDto(saved, now);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PromotionCampaignDTO> getLandingPromotions() {
        Instant now = Instant.now();
        return couponRepository.findByUserIdIsNullOrderByCreatedAtDesc().stream()
                .filter(c -> Boolean.TRUE.equals(c.getIsActive()))
                .map(c -> toDto(c, now))
                .filter(dto -> CouponPolicyHelper.STATUS_ACTIVE.equals(dto.status()))
                .sorted(Comparator.comparing(PromotionCampaignDTO::displayOrder, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(PromotionCampaignDTO::createdAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    private Coupon findCampaignOrThrow(Long id) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chiến dịch khuyến mãi với ID: " + id));
        if (coupon.getUserId() != null) {
            throw new BadRequestException("Không thể chỉnh sửa voucher đổi điểm cá nhân của hội viên.");
        }
        return coupon;
    }

    private ValidatedCampaignParams validateCampaignParams(
            PromotionCampaignRequest request,
            int currentUsedCount,
            boolean isNew,
            Instant now) {
        String discountType = request.discountType().trim().toUpperCase(Locale.ROOT);
        if (!"PERCENTAGE".equals(discountType) && !"FIXED_AMOUNT".equals(discountType)) {
            throw new BadRequestException("Loại giảm giá chỉ hỗ trợ PERCENTAGE hoặc FIXED_AMOUNT.");
        }
        if ("PERCENTAGE".equals(discountType) && (request.discountValue() < 1 || request.discountValue() > 100)) {
            throw new BadRequestException("Giá trị giảm theo phần trăm phải nằm trong khoảng 1% đến 100%.");
        }
        if (request.startsAt() != null && !request.startsAt().isBefore(request.expiresAt())) {
            throw new BadRequestException("Thời gian bắt đầu phải trước thời gian kết thúc chiến dịch.");
        }
        if (isNew && !request.expiresAt().isAfter(now)) {
            throw new BadRequestException("Thời gian kết thúc chiến dịch mới phải ở tương lai.");
        }
        if (request.usageLimit() != null && request.usageLimit() < currentUsedCount) {
            throw new BadRequestException(
                    "Giới hạn lượt sử dụng (" + request.usageLimit() + ") không thể nhỏ hơn số lượt đã dùng (" + currentUsedCount + ").");
        }

        int minOrder = request.minOrderAmount() != null ? request.minOrderAmount() : 0;
        Integer maxDiscount = "FIXED_AMOUNT".equals(discountType)
                ? request.discountValue()
                : request.maxDiscountAmount();
        String channels = normalizeChannels(request.applicableChannels());
        Instant startsAt = request.startsAt() != null ? request.startsAt() : now;

        return new ValidatedCampaignParams(discountType, minOrder, maxDiscount, startsAt, request.expiresAt(), request.usageLimit(), channels);
    }

    private String normalizeChannels(String raw) {
        if (raw == null || raw.isBlank()) {
            return CouponPolicyHelper.CHANNEL_ALL;
        }
        Set<String> tokens = Arrays.stream(raw.split(","))
                .map(s -> s.trim().toUpperCase(Locale.ROOT))
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
        if (tokens.isEmpty() || tokens.contains(CouponPolicyHelper.CHANNEL_ALL)) {
            return CouponPolicyHelper.CHANNEL_ALL;
        }
        for (String token : tokens) {
            if (!VALID_CHANNELS.contains(token)) {
                throw new BadRequestException("Kênh áp dụng không hợp lệ: " + token);
            }
        }
        if (tokens.contains(CouponPolicyHelper.CHANNEL_WEB_BOOKING)
                && tokens.contains(CouponPolicyHelper.CHANNEL_CONCESSION_POS)) {
            return CouponPolicyHelper.CHANNEL_ALL;
        }
        return tokens.stream().sorted().collect(Collectors.joining(","));
    }

    private String resolveInitialStatus(
            Instant startsAt,
            Instant expiresAt,
            Integer usageLimit,
            int usedCount,
            Instant now) {
        if (usageLimit != null && usedCount >= usageLimit) {
            return CouponPolicyHelper.STATUS_EXHAUSTED;
        }
        if (expiresAt != null && expiresAt.isBefore(now)) {
            return CouponPolicyHelper.STATUS_EXPIRED;
        }
        if (startsAt != null && startsAt.isAfter(now)) {
            return CouponPolicyHelper.STATUS_SCHEDULED;
        }
        return CouponPolicyHelper.STATUS_ACTIVE;
    }

    private void recordAudit(Long userId, String action, Long entityId, String summary) {
        try {
            auditLogWriter.record(userId, action, "PROMOTION", String.valueOf(entityId), summary);
        } catch (Exception ex) {
            log.warn("Audit log skipped for promotion {}: {}", entityId, ex.getMessage());
        }
    }

    private PromotionCampaignDTO toDto(Coupon coupon, Instant now) {
        String effectiveStatus = CouponPolicyHelper.computeEffectiveStatus(coupon, now);
        int usedCount = coupon.getUsedCount() != null ? coupon.getUsedCount() : 0;
        Integer remainingQuota = coupon.getUsageLimit() != null
                ? Math.max(0, coupon.getUsageLimit() - usedCount)
                : null;

        return new PromotionCampaignDTO(
                coupon.getId(),
                coupon.getCampaignName() != null ? coupon.getCampaignName() : coupon.getCode(),
                coupon.getCode(),
                coupon.getDescription(),
                coupon.getDiscountType(),
                coupon.getDiscountValue(),
                coupon.getMinOrderAmount(),
                coupon.getMaxDiscountAmount(),
                coupon.getStartsAt(),
                coupon.getExpiresAt(),
                coupon.getUsageLimit(),
                usedCount,
                remainingQuota,
                coupon.getApplicableChannels() != null ? coupon.getApplicableChannels() : CouponPolicyHelper.CHANNEL_ALL,
                effectiveStatus,
                coupon.getIsActive(),
                coupon.getBannerUrl(),
                coupon.getIsFeaturedHero() != null ? coupon.getIsFeaturedHero() : false,
                coupon.getDisplayOrder() != null ? coupon.getDisplayOrder() : 0,
                coupon.getDeactivationReason(),
                coupon.getDeactivatedAt(),
                coupon.getDeactivatedBy(),
                coupon.getCreatedAt(),
                coupon.getUpdatedAt()
        );
    }

    private String normalizeCode(String raw) {
        return raw.trim().toUpperCase(Locale.ROOT);
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private record ValidatedCampaignParams(
            String discountType,
            int minOrderAmount,
            Integer maxDiscountAmount,
            Instant startsAt,
            Instant expiresAt,
            Integer usageLimit,
            String channels
    ) {
    }
}

