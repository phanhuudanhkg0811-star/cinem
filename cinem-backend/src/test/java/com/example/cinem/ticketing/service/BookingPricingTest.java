package com.example.cinem.ticketing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.PhysicalSeat;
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
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class BookingPricingTest {

    private final ShowtimeRepository showtimeRepository = mock(ShowtimeRepository.class);
    private final PhysicalSeatRepository physicalSeatRepository = mock(PhysicalSeatRepository.class);
    private final TicketRepository ticketRepository = mock(TicketRepository.class);
    private final BookingOrderRepository bookingOrderRepository = mock(BookingOrderRepository.class);
    private final SeatLockService seatLockService = mock(SeatLockService.class);
    private final PricingCalculationService pricing = mock(PricingCalculationService.class);
    private BookingServiceImpl service;
    private ScreeningRoom room;

    @BeforeEach
    void setUp() {
        service = new BookingServiceImpl(
                showtimeRepository,
                physicalSeatRepository,
                ticketRepository,
                bookingOrderRepository,
                mock(UserRepository.class),
                mock(FnbItemRepository.class),
                mock(FnbOrderRepository.class),
                seatLockService,
                new TicketSecurityService("test-secret-key-1234567890-test-key"),
                mock(LoyaltyService.class),
                mock(CouponRepository.class),
                mock(CouponRedemptionRepository.class),
                pricing,
                mock(ApplicationEventPublisher.class),
                mock(PaymentTransactionRepository.class));
        room = ScreeningRoom.builder().id(1L).name("R1").roomType("ROOM_2D").build();
        Movie movie = Movie.builder().id(2L).title("M").ageRating("P").durationMinutes(100).build();
        Showtime showtime = Showtime.builder()
                .id(10L).movie(movie).room(room).basePrice(90000)
                .startTime(Instant.parse("2026-11-07T12:00:00Z")).build();
        when(showtimeRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(showtime));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(10L)).thenReturn(Set.of());
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of());
        when(bookingOrderRepository.save(any(BookingOrder.class))).thenAnswer(inv -> {
            BookingOrder o = inv.getArgument(0);
            o.setId(99L);
            return o;
        });
        when(bookingOrderRepository.saveAndFlush(any(BookingOrder.class))).thenAnswer(inv -> {
            BookingOrder o = inv.getArgument(0);
            o.setId(99L);
            return o;
        });
        when(ticketRepository.save(any(Ticket.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private PhysicalSeat seat(long id, String type) {
        return PhysicalSeat.builder().id(id).room(room).seatRow("A").seatColumn((int) id)
                .seatCode("A" + id).seatType(type).build();
    }

    private CreateBookingRequest request(Long... seatIds) {
        return new CreateBookingRequest(10L, List.of(seatIds), null, null, "G", "g@x.com", "0900000000", null, null);
    }

    private PriceQuote quote(int price) {
        return new PriceQuote(price, price, List.of(new PriceLine("BASE", null, "Base", price)));
    }

    @Test
    void ticketUsesQuoteAndStoresSnapshot() {
        PriceQuote vip = quote(135000);
        when(physicalSeatRepository.findAllById(List.of(1L))).thenReturn(List.of(seat(1, "VIP")));
        when(pricing.quoteSeatTypes(eq("ROOM_2D"), eq(90000), any(), anyCollection(), eq(null)))
                .thenReturn(Map.of("VIP", vip));

        service.createBooking(request(1L), null);

        ArgumentCaptor<Ticket> captor = ArgumentCaptor.forClass(Ticket.class);
        verify(ticketRepository).save(captor.capture());
        assertThat(captor.getValue().getUnitPrice()).isEqualTo(135000);
        assertThat(captor.getValue().getPriceBreakdown()).isEqualTo(vip.snapshot());
    }

    @Test
    void orderSubtotalIsSumOfQuotes() {
        when(physicalSeatRepository.findAllById(List.of(1L, 2L, 3L)))
                .thenReturn(List.of(seat(1, "VIP"), seat(2, "VIP"), seat(3, "STANDARD")));
        when(pricing.quoteSeatTypes(any(), anyInt(), any(), anyCollection(), eq(null)))
                .thenReturn(Map.of("VIP", quote(135000), "STANDARD", quote(90000)));

        BookingOrderResponse response = service.createBooking(request(1L, 2L, 3L), null);

        assertThat(response.seatSubtotal()).isEqualTo(135000 + 135000 + 90000);
    }

    @Test
    void usesPriceAtBookingTime() {
        when(physicalSeatRepository.findAllById(List.of(1L))).thenReturn(List.of(seat(1, "VIP")));
        when(pricing.quoteSeatTypes(any(), anyInt(), any(), anyCollection(), eq(null)))
                .thenReturn(Map.of("VIP", quote(150000)));

        BookingOrderResponse response = service.createBooking(request(1L), null);

        assertThat(response.seatSubtotal()).isEqualTo(150000);
        assertThat(response.totalAmount()).isEqualTo(150000);
    }
}
