package com.example.cinem.pos.service;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.notification.service.EmailService;
import com.example.cinem.pos.dto.ApplyCouponRequest;
import com.example.cinem.pos.dto.ApplyCouponResponse;
import com.example.cinem.pos.dto.CouponResponse;
import com.example.cinem.pos.dto.CreateFnbOrderRequest;
import com.example.cinem.pos.dto.FnbOrderResponse;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.entity.CouponRedemption;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.pos.repository.CouponRedemptionRepository;
import com.example.cinem.pos.repository.CouponRepository;
import com.example.cinem.pos.repository.FnbItemRepository;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.pos.service.impl.FnbServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FnbServiceTest {

    @Mock
    private FnbItemRepository fnbItemRepository;

    @Mock
    private FnbOrderRepository fnbOrderRepository;

    @Mock
    private CouponRepository couponRepository;

    @Mock
    private CouponRedemptionRepository couponRedemptionRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailService emailService;

    private FnbServiceImpl fnbService;

    @BeforeEach
    void setUp() {
        fnbService = new FnbServiceImpl(
                fnbItemRepository,
                fnbOrderRepository,
                couponRepository,
                couponRedemptionRepository,
                userRepository,
                emailService
        );
    }

    @Test
    void getMyOrders_returnsListForUser() {
        Long userId = 4L;
        User user = User.builder().id(userId).fullName("Test User").email("u@test.com").build();
        FnbOrder order = FnbOrder.builder()
                .id(1L)
                .posReceiptCode("FNB-12345678")
                .user(user)
                .totalAmount(80000)
                .discountAmount(0)
                .fulfillmentStatus("PENDING")
                .createdAt(Instant.now())
                .orderLines(new ArrayList<>())
                .build();

        when(fnbOrderRepository.findByUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of(order));

        List<FnbOrderResponse> responses = fnbService.getMyOrders(userId, "ALL");
        assertThat(responses).hasSize(1);
        assertThat(responses.get(0).posReceiptCode()).isEqualTo("FNB-12345678");
        assertThat(responses.get(0).fulfillmentStatus()).isEqualTo("PENDING");
    }

    @Test
    void lookupGuestOrder_successWhenMatched() {
        FnbOrder order = FnbOrder.builder()
                .id(2L)
                .posReceiptCode("FNB-88889999")
                .guestName("Guest")
                .guestEmail("guest@test.com")
                .totalAmount(55000)
                .discountAmount(0)
                .fulfillmentStatus("PENDING")
                .createdAt(Instant.now())
                .orderLines(new ArrayList<>())
                .build();

        when(fnbOrderRepository.findByPosReceiptCodeAndGuestEmailIgnoreCase("FNB-88889999", "guest@test.com"))
                .thenReturn(Optional.of(order));

        FnbOrderResponse response = fnbService.lookupGuestOrder("FNB-88889999", "guest@test.com");
        assertThat(response.posReceiptCode()).isEqualTo("FNB-88889999");
        assertThat(response.customerEmail()).isEqualTo("guest@test.com");
    }

    @Test
    void lookupGuestOrder_throwsWhenNotFound() {
        when(fnbOrderRepository.findByPosReceiptCodeAndGuestEmailIgnoreCase("FNB-NOTFOUND", "unknown@test.com"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> fnbService.lookupGuestOrder("FNB-NOTFOUND", "unknown@test.com"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void createFnbOrder_triggersEmailReceipt() {
        FnbItem item = FnbItem.builder()
                .id(10L)
                .itemName("Popcorn")
                .itemType("POPCORN")
                .unitPrice(50000)
                .stockQuantity(100)
                .isAvailable(true)
                .build();

        when(fnbItemRepository.findAllById(List.of(10L))).thenReturn(List.of(item));
        when(fnbOrderRepository.save(any(FnbOrder.class))).thenAnswer(inv -> {
            FnbOrder o = inv.getArgument(0);
            o.setId(100L);
            return o;
        });

        CreateFnbOrderRequest request = new CreateFnbOrderRequest(
                "Guest User",
                "0901234567",
                "guest@example.com",
                null,
                "MOMO",
                List.of(new CreateFnbOrderRequest.OrderItemDto(10L, 1))
        );

        FnbOrderResponse response = fnbService.createFnbOrder(request, null);
        assertThat(response).isNotNull();
        assertThat(response.customerEmail()).isEqualTo("guest@example.com");

        verify(emailService).sendFnbOrderReceipt(any(FnbOrder.class));
    }

    @Test
    void validateCoupon_guestIsRejected() {
        ApplyCouponRequest request = new ApplyCouponRequest("NOEL30", 150000);
        assertThatThrownBy(() -> fnbService.validateCoupon(request, null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Vui lòng đăng nhập");
    }

    @Test
    void validateCoupon_alreadyRedeemedBySameUserIsRejected() {
        Coupon noel = Coupon.builder()
                .id(5L)
                .code("NOEL30")
                .discountType("PERCENTAGE")
                .discountValue(30)
                .minOrderAmount(80000)
                .maxDiscountAmount(50000)
                .status("ACTIVE")
                .isActive(true)
                .expiresAt(Instant.now().plus(10, ChronoUnit.DAYS))
                .build();
        when(couponRepository.findByCodeIgnoreCase("NOEL30")).thenReturn(Optional.of(noel));
        when(couponRedemptionRepository.existsByCouponIdAndUserId(5L, 7L)).thenReturn(true);

        ApplyCouponRequest request = new ApplyCouponRequest("NOEL30", 150000);
        assertThatThrownBy(() -> fnbService.validateCoupon(request, 7L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("đã sử dụng mã ưu đãi 'NOEL30'");
    }

    @Test
    void validateCoupon_memberFirstUseSucceeds() {
        Coupon noel = Coupon.builder()
                .id(5L)
                .code("NOEL30")
                .description("Giảm 30%")
                .discountType("PERCENTAGE")
                .discountValue(30)
                .minOrderAmount(80000)
                .maxDiscountAmount(50000)
                .status("ACTIVE")
                .isActive(true)
                .expiresAt(Instant.now().plus(10, ChronoUnit.DAYS))
                .build();
        when(couponRepository.findByCodeIgnoreCase("NOEL30")).thenReturn(Optional.of(noel));
        when(couponRedemptionRepository.existsByCouponIdAndUserId(5L, 7L)).thenReturn(false);

        ApplyCouponResponse response = fnbService.validateCoupon(new ApplyCouponRequest("NOEL30", 150000), 7L);
        assertThat(response.code()).isEqualTo("NOEL30");
        assertThat(response.discountAmount()).isEqualTo(45000);
        assertThat(response.finalAmount()).isEqualTo(105000);
    }

    @Test
    void validateCoupon_obeysCheckoutChannelAndKeepsLegacyPreviewsCompatible() {
        Coupon coupon = Coupon.builder().code("WEB10").status("ACTIVE").isActive(true)
                .discountType("PERCENTAGE").discountValue(10)
                .applicableChannels(CouponPolicyHelper.CHANNEL_WEB_BOOKING).build();
        when(couponRepository.findByCodeIgnoreCase("WEB10")).thenReturn(Optional.of(coupon));

        ApplyCouponRequest pos = new ApplyCouponRequest("WEB10", 100000, CouponPolicyHelper.CHANNEL_CONCESSION_POS);
        assertThatThrownBy(() -> fnbService.validateCoupon(pos, 7L))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("kênh giao dịch");
        ApplyCouponRequest web = new ApplyCouponRequest("WEB10", 100000, CouponPolicyHelper.CHANNEL_WEB_BOOKING);
        assertThat(fnbService.validateCoupon(web, 7L).discountAmount()).isEqualTo(10000);
        assertThat(fnbService.validateCoupon(new ApplyCouponRequest("WEB10", 100000), 7L).discountAmount())
                .isEqualTo(10000);
    }

    @Test
    void getAvailableCoupons_excludesAlreadyRedeemedCouponsForMember() {
        Coupon used = Coupon.builder()
                .id(5L).code("NOEL30").discountType("PERCENTAGE").discountValue(30)
                .minOrderAmount(80000).isActive(true).status("ACTIVE")
                .expiresAt(Instant.now().plus(10, ChronoUnit.DAYS)).build();
        Coupon unused = Coupon.builder()
                .id(6L).code("VIPMEMBER").discountType("FIXED_AMOUNT").discountValue(25000)
                .minOrderAmount(70000).isActive(true).status("ACTIVE")
                .expiresAt(Instant.now().plus(10, ChronoUnit.DAYS)).build();

        when(couponRepository.findByIsActiveTrueOrderByCreatedAtDesc()).thenReturn(List.of(used, unused));
        when(couponRedemptionRepository.findRedeemedCouponIdsByUserId(7L)).thenReturn(Set.of(5L));

        List<CouponResponse> available = fnbService.getAvailableCoupons(7L);
        assertThat(available).extracting(CouponResponse::code).containsExactly("VIPMEMBER");
    }

    @Test
    void createFnbOrder_guestWithCouponIsRejected() {
        FnbItem item = FnbItem.builder()
                .id(10L).itemName("Combo").itemType("COMBO")
                .unitPrice(100000).stockQuantity(10).isAvailable(true).build();
        when(fnbItemRepository.findAllById(List.of(10L))).thenReturn(List.of(item));

        CreateFnbOrderRequest request = new CreateFnbOrderRequest(
                "Guest User", "0901234567", "guest@example.com", "NOEL30", "MOMO",
                List.of(new CreateFnbOrderRequest.OrderItemDto(10L, 1))
        );

        assertThatThrownBy(() -> fnbService.createFnbOrder(request, null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Vui lòng đăng nhập");
        verify(couponRedemptionRepository, never()).saveAndFlush(any());
    }

    @Test
    void createFnbOrder_memberCanRedeemOnceAndSecondAttemptThrowsConflict() {
        User member = User.builder().id(7L).fullName("Member").email("m@cinem.vn").phoneNumber("0909999999").build();
        FnbItem item = FnbItem.builder()
                .id(10L).itemName("Combo").itemType("COMBO")
                .unitPrice(100000).stockQuantity(10).isAvailable(true).build();
        Coupon noel = Coupon.builder()
                .id(5L).code("NOEL30").discountType("PERCENTAGE").discountValue(30)
                .minOrderAmount(80000).maxDiscountAmount(50000)
                .applicableChannels("ALL").status("ACTIVE").isActive(true)
                .expiresAt(Instant.now().plus(10, ChronoUnit.DAYS)).build();

        when(userRepository.findById(7L)).thenReturn(Optional.of(member));
        when(fnbItemRepository.findAllById(List.of(10L))).thenReturn(List.of(item));
        when(couponRepository.findByCodeIgnoreCase("NOEL30")).thenReturn(Optional.of(noel));
        when(couponRedemptionRepository.existsByCouponIdAndUserId(5L, 7L)).thenReturn(false).thenReturn(true);
        when(couponRepository.incrementUsedCountAtomically(5L)).thenReturn(1);
        when(fnbOrderRepository.save(any(FnbOrder.class))).thenAnswer(inv -> {
            FnbOrder o = inv.getArgument(0);
            o.setId(200L);
            return o;
        });

        CreateFnbOrderRequest request = new CreateFnbOrderRequest(
                null, null, null, "NOEL30", "MOMO",
                List.of(new CreateFnbOrderRequest.OrderItemDto(10L, 1))
        );

        FnbOrderResponse firstOrder = fnbService.createFnbOrder(request, 7L);
        assertThat(firstOrder.discountAmount()).isEqualTo(30000);
        verify(couponRedemptionRepository).saveAndFlush(argThat(r ->
                r.getCouponId().equals(5L)
                        && r.getUserId().equals(7L)
                        && CouponRedemption.ORDER_TYPE_FNB.equals(r.getOrderType())));

        assertThatThrownBy(() -> fnbService.createFnbOrder(request, 7L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("đã sử dụng mã ưu đãi 'NOEL30'");
    }
}
