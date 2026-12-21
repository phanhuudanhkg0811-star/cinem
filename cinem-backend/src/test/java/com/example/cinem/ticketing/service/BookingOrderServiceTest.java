package com.example.cinem.ticketing.service;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.engagement.service.LoyaltyService;
import com.example.cinem.identity.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import com.example.cinem.pos.repository.CouponRedemptionRepository;
import com.example.cinem.pos.repository.CouponRepository;
import com.example.cinem.pos.repository.FnbItemRepository;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.revenue.service.PricingCalculationService;
import com.example.cinem.ticketing.dto.MyBookingOrderSummaryDTO;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.repository.BookingOrderRepository;
import com.example.cinem.ticketing.repository.PaymentTransactionRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.impl.BookingServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingOrderServiceTest {

    @Mock private ShowtimeRepository showtimeRepository;
    @Mock private PhysicalSeatRepository physicalSeatRepository;
    @Mock private TicketRepository ticketRepository;
    @Mock private BookingOrderRepository bookingOrderRepository;
    @Mock private UserRepository userRepository;
    @Mock private FnbItemRepository fnbItemRepository;
    @Mock private FnbOrderRepository fnbOrderRepository;
    @Mock private SeatLockService seatLockService;
    @Mock private TicketSecurityService ticketSecurityService;
    @Mock private LoyaltyService loyaltyService;
    @Mock private PricingCalculationService pricingCalculationService;
    @Mock private CouponRepository couponRepository;
    @Mock private CouponRedemptionRepository couponRedemptionRepository;
    @Mock private ApplicationEventPublisher events;
    @Mock private PaymentTransactionRepository paymentTransactionRepository;

    @InjectMocks
    private BookingServiceImpl bookingService;

    private Showtime upcomingShowtime;
    private Showtime pastShowtime;
    private Movie movie;
    private ScreeningRoom room;

    @BeforeEach
    void setUp() {
        movie = Movie.builder()
                .id(1L)
                .title("Dune: Part Two")
                .posterUrl("https://example.com/poster.jpg")
                .formats(Set.of("2D", "IMAX"))
                .ageRating("T16")
                .durationMinutes(166)
                .build();

        room = ScreeningRoom.builder()
                .id(1L)
                .name("Room 1")
                .roomType("IMAX")
                .build();

        upcomingShowtime = Showtime.builder()
                .id(10L)
                .movie(movie)
                .room(room)
                .startTime(Instant.now().plus(2, ChronoUnit.HOURS))
                .endTime(Instant.now().plus(4, ChronoUnit.HOURS))
                .build();

        pastShowtime = Showtime.builder()
                .id(20L)
                .movie(movie)
                .room(room)
                .startTime(Instant.now().minus(4, ChronoUnit.HOURS))
                .endTime(Instant.now().minus(2, ChronoUnit.HOURS))
                .build();
    }

    @Test
    @DisplayName("getMyOrders with UPCOMING status queries findUpcomingOrders and returns UPCOMING viewingStatus")
    void getMyOrders_upcomingStatus_success() {
        BookingOrder order = BookingOrder.builder()
                .id(100L)
                .orderCode("CNM-20261106-UP01")
                .userId(1L)
                .showtime(upcomingShowtime)
                .status("PAID")
                .totalAmount(120000)
                .tickets(new ArrayList<>())
                .build();

        Page<BookingOrder> page = new PageImpl<>(List.of(order));
        when(bookingOrderRepository.findUpcomingOrders(eq(1L), any(Instant.class), any(Pageable.class)))
                .thenReturn(page);
        when(fnbOrderRepository.findByBookingOrderId(anyLong())).thenReturn(Optional.empty());

        PageResponse<MyBookingOrderSummaryDTO> result = bookingService.getMyOrders(1L, "UPCOMING", 1, 10);

        assertThat(result.items()).hasSize(1);
        MyBookingOrderSummaryDTO item = result.items().get(0);
        assertThat(item.orderCode()).isEqualTo("CNM-20261106-UP01");
        assertThat(item.viewingStatus()).isEqualTo("UPCOMING");
        verify(bookingOrderRepository).findUpcomingOrders(eq(1L), any(Instant.class), any(Pageable.class));
    }

    @Test
    @DisplayName("getMyOrders with WATCHED status queries findWatchedOrders and returns WATCHED viewingStatus")
    void getMyOrders_watchedStatus_success() {
        BookingOrder order = BookingOrder.builder()
                .id(101L)
                .orderCode("CNM-20261106-WA01")
                .userId(1L)
                .showtime(pastShowtime)
                .status("PAID")
                .totalAmount(120000)
                .tickets(new ArrayList<>())
                .build();

        Page<BookingOrder> page = new PageImpl<>(List.of(order));
        when(bookingOrderRepository.findWatchedOrders(eq(1L), any(Instant.class), any(Pageable.class)))
                .thenReturn(page);
        when(fnbOrderRepository.findByBookingOrderId(anyLong())).thenReturn(Optional.empty());

        PageResponse<MyBookingOrderSummaryDTO> result = bookingService.getMyOrders(1L, "WATCHED", 1, 10);

        assertThat(result.items()).hasSize(1);
        MyBookingOrderSummaryDTO item = result.items().get(0);
        assertThat(item.orderCode()).isEqualTo("CNM-20261106-WA01");
        assertThat(item.viewingStatus()).isEqualTo("WATCHED");
        verify(bookingOrderRepository).findWatchedOrders(eq(1L), any(Instant.class), any(Pageable.class));
    }

    @Test
    @DisplayName("getMyOrders with ALL status queries findByUserIdOrderByCreatedAtDesc")
    void getMyOrders_allStatus_success() {
        BookingOrder order = BookingOrder.builder()
                .id(102L)
                .orderCode("CNM-20261106-AL01")
                .userId(1L)
                .showtime(upcomingShowtime)
                .status("PAID")
                .totalAmount(120000)
                .tickets(new ArrayList<>())
                .build();

        Page<BookingOrder> page = new PageImpl<>(List.of(order));
        when(bookingOrderRepository.findByUserIdOrderByCreatedAtDesc(eq(1L), any(Pageable.class)))
                .thenReturn(page);
        when(fnbOrderRepository.findByBookingOrderId(anyLong())).thenReturn(Optional.empty());

        PageResponse<MyBookingOrderSummaryDTO> result = bookingService.getMyOrders(1L, "ALL", 1, 10);

        assertThat(result.items()).hasSize(1);
        verify(bookingOrderRepository).findByUserIdOrderByCreatedAtDesc(eq(1L), any(Pageable.class));
    }
}
