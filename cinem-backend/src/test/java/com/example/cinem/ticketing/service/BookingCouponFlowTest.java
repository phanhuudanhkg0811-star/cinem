package com.example.cinem.ticketing.service;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.engagement.service.LoyaltyService;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.notification.service.EmailService;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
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
    private final PricingCalculationService pricing = mock(PricingCalculationService.class);

    private BookingServiceImpl service;
    private ScreeningRoom room;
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
                mock(LoyaltyService.class),
                couponRepository,
                pricing,
                mock(EmailService.class),
                mock(PaymentTransactionRepository.class)
        );

        room = ScreeningRoom.builder().id(1L).name("Room 1").roomType("2D").build();
        Movie movie = Movie.builder().id(2L).title("Dune 2").ageRating("T16").durationMinutes(166).build();
        Showtime showtime = Showtime.builder()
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

        FnbItem combo = FnbItem.builder().id(7L).itemName("Combo Bap Nuoc").itemType("COMBO").unitPrice(80000).build();
        when(fnbItemRepository.findById(7L)).thenReturn(Optional.of(combo));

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

        BookingOrderResponse res = service.createBooking(request, null);

        assertThat(res.seatSubtotal()).isEqualTo(100000);
        assertThat(res.fnbSubtotal()).isEqualTo(80000);
        assertThat(res.discountAmount()).isEqualTo(30000);
        assertThat(res.totalAmount()).isEqualTo(150000);
        assertThat(res.status()).isEqualTo("PAID");
        assertThat(res.tickets()).hasSize(1);
        verify(fnbOrderRepository, times(1)).save(any(FnbOrder.class));
        verify(couponRepository).incrementUsedCountAtomically(9L);
        verify(seatLockService).releaseLocksForBooking(10L, List.of(1L));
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

        assertThatThrownBy(() -> service.createBooking(request, null))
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
        when(couponRepository.incrementUsedCountAtomically(9L)).thenReturn(0);

        CreateBookingRequest request = new CreateBookingRequest(
                10L, List.of(1L), "tok-user-1", "MOCK_FALLBACK",
                "Khach A", "a@cinem.vn", "0900000000", null, "LASTONE"
        );

        assertThatThrownBy(() -> service.createBooking(request, null))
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
}
