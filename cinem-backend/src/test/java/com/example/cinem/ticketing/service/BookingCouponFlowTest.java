package com.example.cinem.ticketing.service;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.engagement.service.LoyaltyService;
import com.example.cinem.identity.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.entity.CouponRedemption;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.pos.repository.CouponRedemptionRepository;
import com.example.cinem.pos.repository.CouponRepository;
import com.example.cinem.pos.repository.FnbItemRepository;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.pos.service.CouponPolicyHelper;
import com.example.cinem.revenue.service.PriceLine;
import com.example.cinem.revenue.service.PriceQuote;
import com.example.cinem.revenue.service.PricingCalculationService;
import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.Ticket;
import com.example.cinem.ticketing.repository.BookingOrderRepository;
import com.example.cinem.ticketing.repository.PaymentTransactionRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.impl.BookingServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class BookingCouponFlowTest {

    private final ShowtimeRepository showtimeRepository = mock(ShowtimeRepository.class);
    private final PhysicalSeatRepository physicalSeatRepository = mock(PhysicalSeatRepository.class);
    private final TicketRepository ticketRepository = mock(TicketRepository.class);
    private final BookingOrderRepository bookingOrderRepository = mock(BookingOrderRepository.class);
    private final FnbItemRepository fnbItemRepository = mock(FnbItemRepository.class);
    private final FnbOrderRepository fnbOrderRepository = mock(FnbOrderRepository.class);
    private final SeatLockService seatLockService = mock(SeatLockService.class);
    private final CouponRepository couponRepository = mock(CouponRepository.class);
    private final CouponRedemptionRepository couponRedemptionRepository = mock(CouponRedemptionRepository.class);
    private final PricingCalculationService pricing = mock(PricingCalculationService.class);
    private final LoyaltyService loyaltyService = mock(LoyaltyService.class);
    private final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
    private final PaymentTransactionRepository paymentTransactionRepository = mock(PaymentTransactionRepository.class);

    private BookingServiceImpl service;
    private ScreeningRoom room;
    private Showtime showtime;
    private PhysicalSeat seat1;

    @BeforeEach
    void setUp() {
        service = new BookingServiceImpl(
                showtimeRepository,
                physicalSeatRepository,
                ticketRepository,
                bookingOrderRepository,
                mock(UserRepository.class),
                fnbItemRepository,
                fnbOrderRepository,
                seatLockService,
                new TicketSecurityService("test-secret-key-1234567890-test-key"),
                loyaltyService,
                couponRepository,
                couponRedemptionRepository,
                pricing,
                events,
                paymentTransactionRepository
        );

        room = ScreeningRoom.builder().id(1L).name("Room 1").roomType("2D").build();
        Movie movie = Movie.builder().id(2L).title("Dune 2").ageRating("T16").durationMinutes(166).build();
        showtime = Showtime.builder()
                .id(10L)
                .movie(movie)
                .room(room)
                .basePrice(100000)
                .startTime(Instant.now().plus(2, ChronoUnit.HOURS))
                .build();

        seat1 = PhysicalSeat.builder()
                .id(1L)
                .room(room)
                .seatRow("E")
                .seatColumn(5)
                .seatCode("E05")
                .seatType("STANDARD")
                .build();

        when(showtimeRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(showtime));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(10L)).thenReturn(Set.of());
        when(physicalSeatRepository.findAllById(List.of(1L))).thenReturn(List.of(seat1));
        when(pricing.quoteSeatTypes(eq("2D"), eq(100000), any(), anyCollection(), eq(null)))
                .thenReturn(Map.of("STANDARD", new PriceQuote(100000, 100000, List.of(new PriceLine("BASE", null, "Base", 100000)))));
        when(bookingOrderRepository.saveAndFlush(any(BookingOrder.class))).thenAnswer(inv -> {
            BookingOrder o = inv.getArgument(0);
            o.setId(50L);
            return o;
        });
        when(ticketRepository.save(any(Ticket.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    @DisplayName("UC04: createBooking with F&B combo and valid coupon computes discount and persists F&B order")
    void createBooking_withFnbAndValidCoupon_appliesDiscount() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));

        FnbItem combo = FnbItem.builder().id(7L).itemName("Combo Bap Nuoc").itemType("COMBO").unitPrice(80000).stockQuantity(10).isAvailable(true).build();
        when(fnbItemRepository.findById(7L)).thenReturn(Optional.of(combo));
        when(fnbItemRepository.saveAndFlush(any(FnbItem.class))).thenAnswer(inv -> inv.getArgument(0));

        Coupon coupon = Coupon.builder()
                .id(9L)
                .code("CINEM30K")
                .discountType("FIXED_AMOUNT")
                .discountValue(30000)
                .minOrderAmount(100000)
                .applicableChannels(CouponPolicyHelper.CHANNEL_WEB_BOOKING)
                .startsAt(Instant.now().minus(1, ChronoUnit.DAYS))
                .expiresAt(Instant.now().plus(5, ChronoUnit.DAYS))
                .usageLimit(50)
                .usedCount(5)
                .status("ACTIVE")
                .isActive(true)
                .build();
        when(couponRepository.findByCodeIgnoreCase("CINEM30K")).thenReturn(Optional.of(coupon));
        when(couponRedemptionRepository.existsByCouponIdAndUserId(9L, 42L)).thenReturn(false);
        when(couponRepository.incrementUsedCountAtomically(9L)).thenReturn(1);

        CreateBookingRequest request = new CreateBookingRequest(
                10L,
                List.of(1L),
                "tok-user-1",
                "MOCK_FALLBACK",
                "Khach A",
                "a@cinem.vn",
                "0900000000",
                List.of(new CreateBookingRequest.BookingFnbItemRequest(7L, 1)),
                "cinem30k"
        );

        BookingOrderResponse res = service.createBooking(request, 42L);

        assertThat(res.seatSubtotal()).isEqualTo(100000);
        assertThat(res.fnbSubtotal()).isEqualTo(80000);
        assertThat(res.discountAmount()).isEqualTo(30000);
        assertThat(res.totalAmount()).isEqualTo(150000);
        assertThat(res.status()).isEqualTo("PAID");
        assertThat(res.tickets()).hasSize(1);
        assertThat(res.tickets().getFirst().status()).isEqualTo("ISSUED");
        verify(fnbOrderRepository, times(1)).save(any(FnbOrder.class));
        verify(fnbItemRepository, times(1)).saveAndFlush(combo);
        assertThat(combo.getStockQuantity()).isEqualTo(9);
        verify(couponRepository).incrementUsedCountAtomically(9L);
        verify(couponRedemptionRepository).saveAndFlush(argThat(r ->
                r.getCouponId().equals(9L)
                        && r.getUserId().equals(42L)
                        && CouponRedemption.ORDER_TYPE_BOOKING.equals(r.getOrderType())));
        verify(seatLockService).releaseLocksForBooking(10L, List.of(1L));
    }

    @Test
    @DisplayName("UC04/UC19: createBooking rejects unauthenticated guest trying to apply coupon")
    void createBooking_guestWithCoupon_throwsBadRequest() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "MOCK_FALLBACK",
                "Khach A", "a@cinem.vn", "0900000000", null, "NOEL30"
        );

        assertThatThrownBy(() -> service.createBooking(request, null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Vui lòng đăng nhập");
        verify(couponRepository, never()).incrementUsedCountAtomically(any());
        verify(couponRedemptionRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("UC04/UC19: createBooking rejects reusing a coupon already redeemed by same user")
    void createBooking_duplicateCouponBySameUser_throwsConflict() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));

        Coupon coupon = Coupon.builder()
                .id(5L)
                .code("NOEL30")
                .discountType("PERCENTAGE")
                .discountValue(30)
                .minOrderAmount(80000)
                .maxDiscountAmount(50000)
                .applicableChannels("ALL")
                .expiresAt(Instant.now().plus(5, ChronoUnit.DAYS))
                .status("ACTIVE")
                .isActive(true)
                .build();
        when(couponRepository.findByCodeIgnoreCase("NOEL30")).thenReturn(Optional.of(coupon));
        when(couponRedemptionRepository.existsByCouponIdAndUserId(5L, 42L)).thenReturn(true);

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "MOCK_FALLBACK",
                "Khach A", "a@cinem.vn", "0900000000", null, "NOEL30"
        );

        assertThatThrownBy(() -> service.createBooking(request, 42L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("đã sử dụng mã ưu đãi 'NOEL30'");
        verify(couponRepository, never()).incrementUsedCountAtomically(any());
    }

    @Test
    @DisplayName("UC04/UC19: createBooking translates concurrent unique violation on coupon_redemptions to ConflictException")
    void createBooking_concurrentDuplicateCouponRace_throwsConflict() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));

        Coupon coupon = Coupon.builder()
                .id(5L)
                .code("NOEL30")
                .discountType("PERCENTAGE")
                .discountValue(30)
                .minOrderAmount(80000)
                .maxDiscountAmount(50000)
                .applicableChannels("ALL")
                .expiresAt(Instant.now().plus(5, ChronoUnit.DAYS))
                .status("ACTIVE")
                .isActive(true)
                .build();
        when(couponRepository.findByCodeIgnoreCase("NOEL30")).thenReturn(Optional.of(coupon));
        when(couponRedemptionRepository.existsByCouponIdAndUserId(5L, 42L)).thenReturn(false);
        when(couponRepository.incrementUsedCountAtomically(5L)).thenReturn(1);
        when(couponRedemptionRepository.saveAndFlush(any(CouponRedemption.class)))
                .thenThrow(new DataIntegrityViolationException("uq_coupon_redemptions_coupon_user"));

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "MOCK_FALLBACK",
                "Khach A", "a@cinem.vn", "0900000000", null, "NOEL30"
        );

        assertThatThrownBy(() -> service.createBooking(request, 42L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("đã sử dụng mã ưu đãi 'NOEL30'");
    }

    @Test
    @DisplayName("UC04: createBooking with non-existent coupon rejects with BadRequestException")
    void createBooking_nonExistentCoupon_throwsBadRequest() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));
        when(couponRepository.findByCodeIgnoreCase("INVALID")).thenReturn(Optional.empty());
        when(couponRepository.findByCodeIgnoreCaseAndIsActiveTrue("INVALID")).thenReturn(Optional.empty());

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "MOCK_FALLBACK",
                "Khach A", "a@cinem.vn", "0900000000", null, "INVALID"
        );

        assertThatThrownBy(() -> service.createBooking(request, 42L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("không tồn tại hoặc đã hết hiệu lực");
    }

    @Test
    @DisplayName("UC04: createBooking throws ConflictException when atomic coupon quota hits limit")
    void createBooking_exhaustedCouponQuotaRace_throwsConflict() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));

        Coupon coupon = Coupon.builder()
                .id(9L)
                .code("LASTONE")
                .discountType("FIXED_AMOUNT")
                .discountValue(20000)
                .minOrderAmount(0)
                .applicableChannels("ALL")
                .expiresAt(Instant.now().plus(2, ChronoUnit.DAYS))
                .usageLimit(10)
                .usedCount(9)
                .status("ACTIVE")
                .isActive(true)
                .build();
        when(couponRepository.findByCodeIgnoreCase("LASTONE")).thenReturn(Optional.of(coupon));
        when(couponRedemptionRepository.existsByCouponIdAndUserId(9L, 42L)).thenReturn(false);
        when(couponRepository.incrementUsedCountAtomically(9L)).thenReturn(0);

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "MOCK_FALLBACK",
                "Khach A", "a@cinem.vn", "0900000000", null, "LASTONE"
        );

        assertThatThrownBy(() -> service.createBooking(request, 42L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("đã hết lượt sử dụng");
    }

    @Test
    @DisplayName("UC03/UC04: createBooking rejects when seat is currently locked by another clientToken")
    void createBooking_seatLockedByAnotherClient_throwsConflict() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-other-user"));

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "MOCK_FALLBACK",
                "Khach A", "a@cinem.vn", "0900000000", null, null
        );

        assertThatThrownBy(() -> service.createBooking(request, null))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("đang được khách hàng khác giữ chỗ");
    }

    @Test
    @DisplayName("Plan 05 / B007: createBooking rejects when F&B stock is insufficient (including duplicate lines)")
    void createBooking_insufficientFnbStock_throwsConflict() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));
        FnbItem combo = FnbItem.builder().id(7L).itemName("Solo Combo").itemType("COMBO").unitPrice(65000).stockQuantity(2).isAvailable(true).build();
        when(fnbItemRepository.findById(7L)).thenReturn(Optional.of(combo));

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "VNPAY",
                "Khach A", "a@cinem.vn", "0900000000",
                List.of(
                        new CreateBookingRequest.BookingFnbItemRequest(7L, 2),
                        new CreateBookingRequest.BookingFnbItemRequest(7L, 1)
                ),
                null
        );

        assertThatThrownBy(() -> service.createBooking(request, null))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("chỉ còn 2 phần trong kho");
        verify(fnbItemRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Plan 05 / B007: markPaymentFailed cancels F&B order and restores F&B stock atomically")
    void markPaymentFailed_restoresFnbStockAtomically() {
        FnbItem combo = FnbItem.builder().id(7L).itemName("Solo Combo").itemType("COMBO").unitPrice(65000).stockQuantity(8).build();
        FnbOrder fnbOrder = FnbOrder.builder().id(88L).bookingOrderId(50L).fulfillmentStatus("PENDING").build();
        fnbOrder.getOrderLines().add(FnbOrderLine.builder().fnbOrder(fnbOrder).fnbItem(combo).quantity(2).subtotalPrice(130000).build());

        BookingOrder pending = BookingOrder.builder()
                .id(50L).orderCode("CNM-FAIL-1").couponCode("NOEL30").showtime(showtime).status("PENDING_PAYMENT").totalAmount(230000).build();
        when(bookingOrderRepository.findByOrderCodeForUpdate("CNM-FAIL-1")).thenReturn(Optional.of(pending));
        when(ticketRepository.findByBookingOrderId(50L)).thenReturn(List.of());
        when(fnbOrderRepository.findByBookingOrderId(50L)).thenReturn(Optional.of(fnbOrder));

        service.markPaymentFailed("CNM-FAIL-1", "Cancelled", "TXN-1", "VNPAY", "{}");

        assertThat(fnbOrder.getFulfillmentStatus()).isEqualTo("CANCELLED");
        verify(fnbItemRepository).restoreStockAtomically(7L, 2);
        verify(couponRepository).releaseUsedCountAtomically("NOEL30");
        verify(couponRedemptionRepository).deleteByOrderCode("CNM-FAIL-1");
    }

    @Test
    @DisplayName("Plan 03: completePaidBooking is idempotent when order is already PAID")
    void completePaidBooking_alreadyPaid_doesNotDuplicateSideEffects() {
        BookingOrder paidOrder = BookingOrder.builder()
                .id(50L).orderCode("CNM-PAID-1").userId(4L).showtime(showtime)
                .seatSubtotal(100000).fnbSubtotal(0).discountAmount(0).totalAmount(100000)
                .status("PAID").guestEmail("a@cinem.vn").build();
        when(bookingOrderRepository.findByOrderCodeForUpdate("CNM-PAID-1")).thenReturn(Optional.of(paidOrder));
        when(fnbOrderRepository.findByBookingOrderId(50L)).thenReturn(Optional.empty());

        BookingOrderResponse res = service.completePaidBooking("CNM-PAID-1", "TXN-DUP", "VNPAY", "{}");

        assertThat(res.status()).isEqualTo("PAID");
        verify(paymentTransactionRepository, never()).save(any());
        verify(loyaltyService, never()).accumulatePoints(any(), any(), any(), anyInt());
        verify(events, never()).publishEvent(any(Object.class));
    }

    @Test
    @DisplayName("Plan 06 / B008: getBookingByOrderCodeAuthorized enforces owner, role, or email verification")
    void getBookingByOrderCodeAuthorized_enforcesAccessControl() {
        BookingOrder order = BookingOrder.builder()
                .id(50L).orderCode("CNM-SEC-1").userId(4L).showtime(showtime)
                .seatSubtotal(100000).fnbSubtotal(0).discountAmount(0).totalAmount(100000)
                .status("PAID").guestEmail("owner@cinem.vn").guestPhone("0909111222").build();
        order.getTickets().add(Ticket.builder().seat(seat1).status("CHECKED_IN").build());
        when(bookingOrderRepository.findByOrderCode("CNM-SEC-1")).thenReturn(Optional.of(order));
        when(fnbOrderRepository.findByBookingOrderId(50L)).thenReturn(Optional.empty());

        // Anonymous without email/phone -> Forbidden
        assertThatThrownBy(() -> service.getBookingByOrderCodeAuthorized("CNM-SEC-1", null, null, null, null))
                .isInstanceOf(ForbiddenException.class);

        // Wrong customer -> Forbidden
        assertThatThrownBy(() -> service.getBookingByOrderCodeAuthorized("CNM-SEC-1", 99L, "CUSTOMER", null, null))
                .isInstanceOf(ForbiddenException.class);

        // Matching guest email -> Allowed
        BookingOrderResponse guestRes = service.getBookingByOrderCodeAuthorized("CNM-SEC-1", null, null, "OWNER@CINEM.VN", null);
        assertThat(guestRes.orderCode()).isEqualTo("CNM-SEC-1");
        assertThat(guestRes.tickets().getFirst().status()).isEqualTo("CHECKED_IN");

        // Owner customer -> Allowed
        BookingOrderResponse ownerRes = service.getBookingByOrderCodeAuthorized("CNM-SEC-1", 4L, "CUSTOMER", null, null);
        assertThat(ownerRes.orderCode()).isEqualTo("CNM-SEC-1");

        // Staff role (both unprefixed and Spring Security ROLE_ enum name) -> Allowed
        BookingOrderResponse staffRes = service.getBookingByOrderCodeAuthorized("CNM-SEC-1", 3L, "STAFF", null, null);
        assertThat(staffRes.orderCode()).isEqualTo("CNM-SEC-1");

        // P1: BookingController passes principal.getRole().name() ("ROLE_STAFF" / "ROLE_ADMIN")
        BookingOrderResponse roleStaffRes = service.getBookingByOrderCodeAuthorized("CNM-SEC-1", 3L, "ROLE_STAFF", null, null);
        assertThat(roleStaffRes.orderCode()).isEqualTo("CNM-SEC-1");

        BookingOrderResponse roleAdminRes = service.getBookingByOrderCodeAuthorized("CNM-SEC-1", 1L, "ROLE_ADMIN", null, null);
        assertThat(roleAdminRes.orderCode()).isEqualTo("CNM-SEC-1");

        // Wrong ROLE_CUSTOMER without matching email/phone -> Still Forbidden
        assertThatThrownBy(() -> service.getBookingByOrderCodeAuthorized("CNM-SEC-1", 99L, "ROLE_CUSTOMER", null, null))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    @DisplayName("B011: initiatePendingBooking rejects checkout when seat was never held in Redis")
    void initiatePendingBooking_withoutSeatHold_throwsConflict() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of());

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "VNPAY",
                "Khach A", "a@cinem.vn", "0900000000", null, null
        );

        assertThatThrownBy(() -> service.initiatePendingBooking(request, 42L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("hết hạn hoặc ghế chưa được giữ chỗ");
        verify(bookingOrderRepository, never()).saveAndFlush(any());
        verify(ticketRepository, never()).save(any());
    }

    @Test
    @DisplayName("B011: initiatePendingBooking rejects checkout when clientToken is blank even if seat is held")
    void initiatePendingBooking_blankClientToken_throwsConflict() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "   ", "VNPAY",
                "Khach A", "a@cinem.vn", "0900000000", null, null
        );

        assertThatThrownBy(() -> service.initiatePendingBooking(request, 42L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("đang được khách hàng khác giữ chỗ");
        verify(bookingOrderRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("B011: initiatePendingBooking succeeds when seat is actively held by matching clientToken")
    void initiatePendingBooking_withMatchingHold_createsPendingOrder() {
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "tok-user-1"));

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "VNPAY",
                "Khach A", "a@cinem.vn", "0900000000", null, null
        );

        BookingOrderResponse res = service.initiatePendingBooking(request, 42L);

        assertThat(res.status()).isEqualTo("PENDING_PAYMENT");
        assertThat(res.totalAmount()).isEqualTo(100000);
        verify(bookingOrderRepository).saveAndFlush(any(BookingOrder.class));
        verify(seatLockService, never()).releaseLocksForBooking(anyLong(), anyList());
    }
}
