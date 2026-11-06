package com.example.cinem.pos.service.impl;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.notification.service.EmailService;
import com.example.cinem.pos.dto.*;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.pos.repository.CouponRepository;
import com.example.cinem.pos.repository.FnbItemRepository;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.pos.service.FnbService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class FnbServiceImpl implements FnbService {

    private final FnbItemRepository fnbItemRepository;
    private final FnbOrderRepository fnbOrderRepository;
    private final CouponRepository couponRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    @Transactional(readOnly = true)
    public List<FnbItemResponse> getAvailableItems() {
        return fnbItemRepository.findByIsAvailableTrueOrderByUnitPriceAsc()
                .stream()
                .map(this::mapToItemResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ApplyCouponResponse validateCoupon(ApplyCouponRequest request) {
        String code = request.code().trim().toUpperCase();
        Coupon coupon = couponRepository.findByCodeIgnoreCaseAndIsActiveTrue(code)
                .orElseThrow(() -> new BadRequestException("Mã giảm giá '" + code + "' không tồn tại hoặc đã hết hiệu lực."));

        if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Mã giảm giá '" + code + "' đã hết hạn sử dụng.");
        }

        if (request.orderAmount() < coupon.getMinOrderAmount()) {
            throw new BadRequestException("Đơn hàng chưa đạt giá trị tối thiểu " + coupon.getMinOrderAmount() + "đ để áp dụng mã này.");
        }

        int discount = 0;
        if ("FIXED_AMOUNT".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = coupon.getDiscountValue();
        } else if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = (request.orderAmount() * coupon.getDiscountValue()) / 100;
            if (coupon.getMaxDiscountAmount() != null && discount > coupon.getMaxDiscountAmount()) {
                discount = coupon.getMaxDiscountAmount();
            }
        }

        discount = Math.min(discount, request.orderAmount());
        int finalAmount = Math.max(0, request.orderAmount() - discount);

        return new ApplyCouponResponse(
                coupon.getCode(),
                coupon.getDescription(),
                discount,
                finalAmount,
                true
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<CouponResponse> getAvailableCoupons(Long userId) {
        Instant now = Instant.now();
        List<Coupon> allCoupons = couponRepository.findByIsActiveTrueOrderByCreatedAtDesc();

        return allCoupons.stream()
                .filter(c -> c.getExpiresAt() == null || c.getExpiresAt().isAfter(now))
                .filter(c -> c.getUserId() == null || (userId != null && c.getUserId().equals(userId)))
                .map(c -> new CouponResponse(
                        c.getId(),
                        c.getCode(),
                        c.getDescription(),
                        c.getDiscountType(),
                        c.getDiscountValue(),
                        c.getMinOrderAmount(),
                        c.getMaxDiscountAmount(),
                        c.getIsActive(),
                        c.getExpiresAt(),
                        c.getUserId()
                ))
                .toList();
    }

    @Override
    @Transactional
    public FnbOrderResponse createFnbOrder(CreateFnbOrderRequest request, Long currentUserId) {
        User memberUser = null;
        String customerName;
        String customerPhone;
        String customerEmail;

        if (currentUserId != null) {
            memberUser = userRepository.findById(currentUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("Tài khoản thành viên không tồn tại"));
            customerName = memberUser.getFullName();
            customerPhone = memberUser.getPhoneNumber() != null ? memberUser.getPhoneNumber() : request.guestPhone();
            customerEmail = memberUser.getEmail();
        } else {
            // Validate guest inputs
            if (request.guestName() == null || request.guestName().isBlank()) {
                throw new BadRequestException("Vui lòng nhập họ và tên khách hàng.");
            }
            if (request.guestPhone() == null || request.guestPhone().isBlank()) {
                throw new BadRequestException("Vui lòng nhập số điện thoại liên hệ.");
            }
            if (request.guestEmail() == null || request.guestEmail().isBlank()) {
                throw new BadRequestException("Vui lòng nhập địa chỉ email nhận thông tin.");
            }
            customerName = request.guestName().trim();
            customerPhone = request.guestPhone().trim();
            customerEmail = request.guestEmail().trim();
        }

        // Fetch and validate items
        List<Long> itemIds = request.items().stream().map(CreateFnbOrderRequest.OrderItemDto::itemId).toList();
        Map<Long, FnbItem> itemMap = fnbItemRepository.findAllById(itemIds)
                .stream()
                .collect(Collectors.toMap(FnbItem::getId, Function.identity()));

        int subtotal = 0;
        List<FnbOrderLine> orderLines = new ArrayList<>();

        for (CreateFnbOrderRequest.OrderItemDto itemDto : request.items()) {
            FnbItem item = itemMap.get(itemDto.itemId());
            if (item == null || !Boolean.TRUE.equals(item.getIsAvailable())) {
                throw new BadRequestException("Món bắp nước không khả dụng hoặc không tồn tại (ID: " + itemDto.itemId() + ")");
            }
            if (itemDto.quantity() <= 0) {
                throw new BadRequestException("Số lượng món phải lớn hơn 0");
            }
            if (item.getStockQuantity() < itemDto.quantity()) {
                throw new BadRequestException("Món '" + item.getItemName() + "' không đủ số lượng trong kho.");
            }

            // Deduct stock
            item.setStockQuantity(item.getStockQuantity() - itemDto.quantity());
            fnbItemRepository.save(item);

            int lineSubtotal = item.getUnitPrice() * itemDto.quantity();
            subtotal += lineSubtotal;

            FnbOrderLine line = FnbOrderLine.builder()
                    .fnbItem(item)
                    .quantity(itemDto.quantity())
                    .subtotalPrice(lineSubtotal)
                    .build();
            orderLines.add(line);
        }

        // Coupon calculation
        int discount = 0;
        String appliedCouponCode = null;
        if (request.couponCode() != null && !request.couponCode().isBlank()) {
            ApplyCouponResponse couponRes = validateCoupon(new ApplyCouponRequest(request.couponCode(), subtotal));
            discount = couponRes.discountAmount();
            appliedCouponCode = couponRes.code();
        }

        int finalTotal = Math.max(0, subtotal - discount);
        String paymentMethod = request.paymentMethod() != null && !request.paymentMethod().isBlank()
                ? request.paymentMethod().toUpperCase()
                : "MOMO";

        String receiptCode = generateReceiptCode();

        FnbOrder order = FnbOrder.builder()
                .posReceiptCode(receiptCode)
                .user(memberUser)
                .guestName(memberUser == null ? customerName : null)
                .guestPhone(memberUser == null ? customerPhone : null)
                .guestEmail(memberUser == null ? customerEmail : null)
                .discountAmount(discount)
                .couponCode(appliedCouponCode)
                .totalAmount(finalTotal)
                .paymentMethod(paymentMethod)
                .fulfillmentStatus("PENDING")
                .build();

        for (FnbOrderLine line : orderLines) {
            line.setFnbOrder(order);
        }
        order.setOrderLines(orderLines);

        FnbOrder savedOrder = fnbOrderRepository.save(order);
        log.info("F&B Order created successfully: {} for {}", receiptCode, customerEmail);

        try {
            emailService.sendFnbOrderReceipt(savedOrder);
        } catch (Exception ex) {
            log.warn("Failed to dispatch F&B email receipt for #{}: {}", receiptCode, ex.getMessage());
        }

        // Generate mock MoMo payment link / QR simulation
        String paymentUrl = "https://test-payment.momo.vn/v2/gateway/pay?orderId=" + receiptCode + "&amount=" + finalTotal;

        return mapToOrderResponse(savedOrder, customerName, customerPhone, customerEmail, subtotal, paymentUrl);
    }

    @Override
    @Transactional(readOnly = true)
    public FnbOrderResponse getOrderByCode(String posReceiptCode) {
        FnbOrder order = fnbOrderRepository.findByPosReceiptCode(posReceiptCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng bắp nước với mã: " + posReceiptCode));

        String customerName = order.getUser() != null ? order.getUser().getFullName() : order.getGuestName();
        String customerPhone = order.getUser() != null ? order.getUser().getPhoneNumber() : order.getGuestPhone();
        String customerEmail = order.getUser() != null ? order.getUser().getEmail() : order.getGuestEmail();
        int subtotal = order.getTotalAmount() + order.getDiscountAmount();

        return mapToOrderResponse(order, customerName, customerPhone, customerEmail, subtotal, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FnbOrderResponse> getMyOrders(Long userId, String fulfillmentStatus) {
        if (userId == null) {
            return List.of();
        }

        List<FnbOrder> orders;
        if (fulfillmentStatus != null && !fulfillmentStatus.isBlank() && !"ALL".equalsIgnoreCase(fulfillmentStatus)) {
            orders = fnbOrderRepository.findByUserIdAndFulfillmentStatusOrderByCreatedAtDesc(userId, fulfillmentStatus.toUpperCase());
        } else {
            orders = fnbOrderRepository.findByUserIdOrderByCreatedAtDesc(userId);
        }

        return orders.stream().map(order -> {
            String customerName = order.getUser() != null ? order.getUser().getFullName() : order.getGuestName();
            String customerPhone = order.getUser() != null ? order.getUser().getPhoneNumber() : order.getGuestPhone();
            String customerEmail = order.getUser() != null ? order.getUser().getEmail() : order.getGuestEmail();
            int subtotal = order.getTotalAmount() + order.getDiscountAmount();
            return mapToOrderResponse(order, customerName, customerPhone, customerEmail, subtotal, null);
        }).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public FnbOrderResponse lookupGuestOrder(String receiptCode, String guestEmail) {
        if (receiptCode == null || receiptCode.isBlank() || guestEmail == null || guestEmail.isBlank()) {
            throw new BadRequestException("Vui lòng cung cấp đầy đủ mã đơn hàng và địa chỉ email.");
        }

        FnbOrder order = fnbOrderRepository.findByPosReceiptCodeAndGuestEmailIgnoreCase(receiptCode.trim(), guestEmail.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng bắp nước với mã " + receiptCode + " và email " + guestEmail));

        String customerName = order.getGuestName() != null ? order.getGuestName() : (order.getUser() != null ? order.getUser().getFullName() : "Quý Khách");
        String customerPhone = order.getGuestPhone() != null ? order.getGuestPhone() : (order.getUser() != null ? order.getUser().getPhoneNumber() : "");
        int subtotal = order.getTotalAmount() + order.getDiscountAmount();

        return mapToOrderResponse(order, customerName, customerPhone, guestEmail, subtotal, null);
    }

    @Override
    @Transactional
    public FnbOrderResponse fulfillOrder(String receiptCode, Long staffId) {
        FnbOrder order = fnbOrderRepository.findByPosReceiptCode(receiptCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng bắp nước với mã: " + receiptCode));

        order.setFulfillmentStatus("FULFILLED");
        if (staffId != null) {
            order.setStaff(userRepository.findById(staffId).orElse(null));
        }

        FnbOrder updated = fnbOrderRepository.save(order);
        log.info("FnbOrder #{} fulfilled by staff {}", receiptCode, staffId);

        String customerName = updated.getUser() != null ? updated.getUser().getFullName() : updated.getGuestName();
        String customerPhone = updated.getUser() != null ? updated.getUser().getPhoneNumber() : updated.getGuestPhone();
        String customerEmail = updated.getUser() != null ? updated.getUser().getEmail() : updated.getGuestEmail();
        int subtotal = updated.getTotalAmount() + updated.getDiscountAmount();

        return mapToOrderResponse(updated, customerName, customerPhone, customerEmail, subtotal, null);
    }

    private FnbItemResponse mapToItemResponse(FnbItem item) {
        return new FnbItemResponse(
                item.getId(),
                item.getItemName(),
                item.getItemType(),
                item.getUnitPrice(),
                item.getStockQuantity(),
                item.getIsAvailable(),
                item.getImageUrl()
        );
    }

    private FnbOrderResponse mapToOrderResponse(FnbOrder order, String customerName, String customerPhone, String customerEmail, int subtotal, String paymentUrl) {
        List<FnbOrderResponse.OrderLineDto> items = order.getOrderLines().stream()
                .map(line -> new FnbOrderResponse.OrderLineDto(
                        line.getFnbItem().getId(),
                        line.getFnbItem().getItemName(),
                        line.getFnbItem().getUnitPrice(),
                        line.getQuantity(),
                        line.getSubtotalPrice()
                ))
                .toList();

        return new FnbOrderResponse(
                order.getId(),
                order.getPosReceiptCode(),
                customerName,
                customerPhone,
                customerEmail,
                subtotal,
                order.getDiscountAmount(),
                order.getTotalAmount(),
                order.getCouponCode(),
                order.getPaymentMethod(),
                order.getFulfillmentStatus(),
                paymentUrl,
                order.getCreatedAt(),
                items
        );
    }

    private String generateReceiptCode() {
        StringBuilder sb = new StringBuilder("FNB-");
        for (int i = 0; i < 8; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }
}

