package com.example.cinem.ticketing;

import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.ticketing.dto.LockSeatsRequest;
import com.example.cinem.ticketing.dto.SeatLockResponse;
import com.example.cinem.ticketing.dto.UnlockSeatsRequest;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.impl.SeatLockServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.core.ZSetOperations;

import java.time.Duration;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SeatLockServiceTest {

    @Mock
    private StringRedisTemplate stringRedisTemplate;

    @Mock
    private ShowtimeRepository showtimeRepository;

    @Mock
    private PhysicalSeatRepository physicalSeatRepository;

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private ValueOperations<String, String> valueOperations;

    @Mock
    private ZSetOperations<String, String> zSetOperations;

    @InjectMocks
    private SeatLockServiceImpl seatLockService;

    private Showtime showtime;
    private PhysicalSeat seat1;

    @BeforeEach
    void setUp() {
        ScreeningRoom room = new ScreeningRoom();
        room.setId(1L);
        room.setName("Phòng 01");

        showtime = new Showtime();
        showtime.setId(100L);
        showtime.setRoom(room);

        seat1 = new PhysicalSeat();
        seat1.setId(10L);
        seat1.setSeatCode("A01");
        seat1.setSeatRow("A");
        seat1.setSeatColumn(1);
        seat1.setSeatType("STANDARD");
        seat1.setRoom(room);
    }

    @Test
    void lockSeats_successWhenAvailable() {
        when(showtimeRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(showtime));
        when(physicalSeatRepository.findAllById(List.of(10L))).thenReturn(List.of(seat1));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(100L)).thenReturn(Collections.emptySet());

        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(stringRedisTemplate.opsForZSet()).thenReturn(zSetOperations);
        when(valueOperations.get("cinem:lock:100:10")).thenReturn(null);

        LockSeatsRequest request = new LockSeatsRequest(List.of(10L), "client-uuid-1");
        SeatLockResponse response = seatLockService.lockSeats(100L, request);

        assertNotNull(response);
        assertEquals(100L, response.showtimeId());
        assertEquals("client-uuid-1", response.clientToken());
        assertEquals(1, response.lockedSeatIds().size());
        assertEquals(10L, response.lockedSeatIds().get(0));

        verify(valueOperations).set(eq("cinem:lock:100:10"), eq("client-uuid-1"), eq(Duration.ofSeconds(300)));
        verify(zSetOperations).add(eq("cinem:showtime:100:locks"), eq("10"), anyDouble());
    }

    @Test
    void lockSeats_throwsConflictWhenHeldByAnotherClient() {
        when(showtimeRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(showtime));
        when(physicalSeatRepository.findAllById(List.of(10L))).thenReturn(List.of(seat1));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(100L)).thenReturn(Collections.emptySet());

        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("cinem:lock:100:10")).thenReturn("another-client-token");

        LockSeatsRequest request = new LockSeatsRequest(List.of(10L), "my-client-token");

        ConflictException ex = assertThrows(ConflictException.class, () ->
                seatLockService.lockSeats(100L, request));

        assertTrue(ex.getMessage().contains("đang được khách hàng khác giữ chỗ"));
    }

    @Test
    void unlockSeats_successForOwner() {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(stringRedisTemplate.opsForZSet()).thenReturn(zSetOperations);
        when(valueOperations.get("cinem:lock:100:10")).thenReturn("owner-token");

        UnlockSeatsRequest request = new UnlockSeatsRequest(List.of(10L), "owner-token");
        seatLockService.unlockSeats(100L, request);

        verify(stringRedisTemplate).delete("cinem:lock:100:10");
        verify(zSetOperations).remove("cinem:showtime:100:locks", "10");
    }
}

