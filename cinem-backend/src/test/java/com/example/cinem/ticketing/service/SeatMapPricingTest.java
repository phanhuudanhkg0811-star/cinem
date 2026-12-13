package com.example.cinem.ticketing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.revenue.service.PriceQuote;
import com.example.cinem.revenue.service.PricingCalculationService;
import com.example.cinem.ticketing.dto.SeatDTO;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.impl.SeatReservationServiceImpl;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class SeatMapPricingTest {

    private final ShowtimeRepository showtimeRepository = mock(ShowtimeRepository.class);
    private final PhysicalSeatRepository physicalSeatRepository = mock(PhysicalSeatRepository.class);
    private final TicketRepository ticketRepository = mock(TicketRepository.class);
    private final SeatLockService seatLockService = mock(SeatLockService.class);
    private final PricingCalculationService pricing = mock(PricingCalculationService.class);
    private final ContiguousSeatAllocator allocator = mock(ContiguousSeatAllocator.class);
    private SeatReservationServiceImpl service;
    private ScreeningRoom room;

    @BeforeEach
    void setUp() {
        service = new SeatReservationServiceImpl(
                showtimeRepository, physicalSeatRepository, ticketRepository, seatLockService, pricing, allocator);
        room = ScreeningRoom.builder().id(1L).name("R1").roomType("ROOM_2D").build();
        Movie movie = Movie.builder().id(2L).title("M").ageRating("P").durationMinutes(100).build();
        Showtime showtime = Showtime.builder()
                .id(10L).movie(movie).room(room).basePrice(90000)
                .startTime(Instant.parse("2026-11-07T12:00:00Z"))
                .endTime(Instant.parse("2026-11-07T14:00:00Z")).build();
        when(showtimeRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(showtime));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(10L)).thenReturn(Set.of());
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of());
    }

    private PhysicalSeat seat(long id, String type) {
        return PhysicalSeat.builder().id(id).room(room).seatRow("A").seatColumn((int) id)
                .seatCode("A" + id).seatType(type).build();
    }

    private PriceQuote quote(int price) {
        return new PriceQuote(price, price, List.of());
    }

    @Test
    void seatPriceComesFromQuote() {
        when(physicalSeatRepository.findByRoomIdAndIsActiveTrueOrderBySeatRowAscSeatColumnAsc(1L))
                .thenReturn(List.of(seat(1, "VIP")));
        when(pricing.quoteSeatTypes(eq("ROOM_2D"), eq(90000), any(), anyCollection(), eq(null)))
                .thenReturn(Map.of("VIP", quote(135000)));

        SeatDTO dto = service.getSeatMap(10L).seats().get(0);

        assertThat(dto.price()).isEqualTo(135000);
    }

    @Test
    void blockedSeatDoesNotBreakMap() {
        when(physicalSeatRepository.findByRoomIdAndIsActiveTrueOrderBySeatRowAscSeatColumnAsc(1L))
                .thenReturn(List.of(seat(1, "STANDARD"), seat(2, "BLOCKED")));
        when(pricing.quoteSeatTypes(any(), anyInt(), any(), anyCollection(), eq(null)))
                .thenReturn(Map.of("STANDARD", quote(90000), "BLOCKED", quote(90000)));

        List<SeatDTO> seats = service.getSeatMap(10L).seats();

        assertThat(seats.get(1).status()).isEqualTo("BLOCKED");
    }

    @Test
    void onlyTheRequestingClientGetsTheirOwnLockExpiry() {
        when(physicalSeatRepository.findByRoomIdAndIsActiveTrueOrderBySeatRowAscSeatColumnAsc(1L))
                .thenReturn(List.of(seat(1, "STANDARD"), seat(2, "STANDARD"), seat(3, "STANDARD")));
        when(pricing.quoteSeatTypes(any(), anyInt(), any(), anyCollection(), eq(null)))
                .thenReturn(Map.of("STANDARD", quote(90000)));
        when(seatLockService.getActiveLocks(10L)).thenReturn(Map.of(1L, "mine", 2L, "other", 3L, "mine"));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(10L)).thenReturn(Set.of(3L));
        Instant expiry = Instant.parse("2026-11-07T12:00:00Z");
        when(seatLockService.getOwnedLockExpiry(10L, List.of(1L), "mine")).thenReturn(expiry);

        var mine = service.getSeatMap(10L, "mine");
        assertThat(mine.lockExpiresAt()).isEqualTo(expiry);
        assertThat(mine.seats()).extracting(SeatDTO::status).containsExactly("SELECTED", "HELD", "BOOKED");

        var guest = service.getSeatMap(10L);
        assertThat(guest.lockExpiresAt()).isNull();
        assertThat(guest.seats()).extracting(SeatDTO::status).containsExactly("HELD", "HELD", "BOOKED");
        verify(seatLockService, never()).getOwnedLockExpiry(eq(10L), anyList(), eq(null));
    }

    @Test
    void quotesOncePerRequest() {
        List<PhysicalSeat> seats = new ArrayList<>();
        for (int i = 1; i <= 100; i++) {
            seats.add(seat(i, i % 2 == 0 ? "VIP" : "STANDARD"));
        }
        when(physicalSeatRepository.findByRoomIdAndIsActiveTrueOrderBySeatRowAscSeatColumnAsc(1L))
                .thenReturn(seats);
        when(pricing.quoteSeatTypes(any(), anyInt(), any(), anyCollection(), eq(null)))
                .thenReturn(Map.of("VIP", quote(110000), "STANDARD", quote(90000)));

        service.getSeatMap(10L);

        verify(pricing, times(1)).quoteSeatTypes(any(), anyInt(), any(), anyCollection(), eq(null));
    }
}
