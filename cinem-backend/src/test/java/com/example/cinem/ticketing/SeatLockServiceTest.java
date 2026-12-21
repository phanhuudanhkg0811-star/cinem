package com.example.cinem.ticketing;

import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.config.RedisConfig;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.ticketing.dto.LockSeatsRequest;
import com.example.cinem.ticketing.dto.SeatLockResponse;
import com.example.cinem.ticketing.dto.UnlockSeatsRequest;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.impl.SeatLockServiceImpl;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;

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

    private DefaultRedisScript<Long> seatLockScript;
    private DefaultRedisScript<Long> seatUnlockScript;
    private SeatLockServiceImpl seatLockService;

    private Showtime showtime;
    private PhysicalSeat seat1;
    private PhysicalSeat seat2;

    @BeforeEach
    void setUp() {
        RedisConfig redisConfig = new RedisConfig();
        seatLockScript = redisConfig.seatLockScript();
        seatUnlockScript = redisConfig.seatUnlockScript();

        seatLockService = new SeatLockServiceImpl(
                stringRedisTemplate,
                showtimeRepository,
                physicalSeatRepository,
                ticketRepository,
                seatLockScript,
                seatUnlockScript
        );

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

        seat2 = new PhysicalSeat();
        seat2.setId(11L);
        seat2.setSeatCode("A02");
        seat2.setSeatRow("A");
        seat2.setSeatColumn(2);
        seat2.setSeatType("STANDARD");
        seat2.setRoom(room);
    }

    @Test
    void lockSeats_successWhenAvailable_executesAtomicLuaScript() {
        when(showtimeRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(showtime));
        when(physicalSeatRepository.findAllById(List.of(10L))).thenReturn(List.of(seat1));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(100L)).thenReturn(Collections.emptySet());
        when(stringRedisTemplate.execute(eq(seatLockScript), anyList(), any(Object[].class))).thenReturn(0L);

        LockSeatsRequest request = new LockSeatsRequest(List.of(10L), "client-uuid-1");
        SeatLockResponse response = seatLockService.lockSeats(100L, request);

        assertNotNull(response);
        assertEquals(100L, response.showtimeId());
        assertEquals("client-uuid-1", response.clientToken());
        assertEquals(1, response.lockedSeatIds().size());
        assertEquals(10L, response.lockedSeatIds().get(0));

        verify(stringRedisTemplate).execute(
                eq(seatLockScript),
                eq(List.of("cinem:showtime:100:locks", "cinem:lock:100:10")),
                eq("client-uuid-1"),
                eq("300"),
                anyString(),
                eq("7200"),
                eq("10")
        );
    }

    @Test
    void lockSeats_throwsConflictReportingExactConflictingSeatInGroup() {
        when(showtimeRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(showtime));
        // Return in reversed order from DB to verify request-order mapping for Lua 1-based index
        when(physicalSeatRepository.findAllById(List.of(10L, 11L))).thenReturn(List.of(seat2, seat1));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(100L)).thenReturn(Collections.emptySet());
        // Lua returns 2 -> second requested seat (seat2 = A02) is held by another client
        when(stringRedisTemplate.execute(eq(seatLockScript), anyList(), any(Object[].class))).thenReturn(2L);

        LockSeatsRequest request = new LockSeatsRequest(List.of(10L, 11L), "my-client-token");

        ConflictException ex = assertThrows(ConflictException.class, () ->
                seatLockService.lockSeats(100L, request));

        assertTrue(ex.getMessage().contains("A02"));
        assertTrue(ex.getMessage().contains("đang được khách hàng khác giữ chỗ"));
    }

    @Test
    void unlockSeats_successForOwner_executesAtomicLuaScript() {
        when(stringRedisTemplate.execute(eq(seatUnlockScript), anyList(), any(Object[].class))).thenReturn(1L);

        UnlockSeatsRequest request = new UnlockSeatsRequest(List.of(10L), "owner-token");
        seatLockService.unlockSeats(100L, request);

        verify(stringRedisTemplate).execute(
                eq(seatUnlockScript),
                eq(List.of("cinem:showtime:100:locks", "cinem:lock:100:10")),
                eq("owner-token"),
                eq("10")
        );
    }

    @Test
    void lockSeats_throwsConflictWhenSeatAlreadyBooked() {
        when(showtimeRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(showtime));
        when(physicalSeatRepository.findAllById(List.of(10L))).thenReturn(List.of(seat1));
        when(ticketRepository.findBookedSeatIdsByShowtimeId(100L)).thenReturn(Set.of(10L));

        LockSeatsRequest request = new LockSeatsRequest(List.of(10L), "client-uuid-2");

        ConflictException ex = assertThrows(ConflictException.class, () ->
                seatLockService.lockSeats(100L, request));

        assertTrue(ex.getMessage().contains("đã được bán"));
        verify(stringRedisTemplate, never()).execute(any(), anyList(), any(Object[].class));
    }

    @Test
    void lockSeats_throwsBadRequestWhenSeatBelongsToAnotherRoom() {
        ScreeningRoom otherRoom = new ScreeningRoom();
        otherRoom.setId(99L);
        PhysicalSeat foreignSeat = new PhysicalSeat();
        foreignSeat.setId(20L);
        foreignSeat.setSeatCode("B01");
        foreignSeat.setRoom(otherRoom);

        when(showtimeRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(showtime));
        when(physicalSeatRepository.findAllById(List.of(20L))).thenReturn(List.of(foreignSeat));

        LockSeatsRequest request = new LockSeatsRequest(List.of(20L), "client-uuid-3");

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                seatLockService.lockSeats(100L, request));

        assertTrue(ex.getMessage().contains("không thuộc phòng chiếu này"));
    }

    @Test
    void lockSeats_throwsNotFoundWhenShowtimeMissing() {
        when(showtimeRepository.findByIdWithDetails(999L)).thenReturn(Optional.empty());

        LockSeatsRequest request = new LockSeatsRequest(List.of(10L), "client-uuid-4");

        assertThrows(ResourceNotFoundException.class, () ->
                seatLockService.lockSeats(999L, request));
    }

    @Test
    void lockSeatsRequest_rejectsMoreThanEightSeats() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            Validator validator = factory.getValidator();
            LockSeatsRequest request = new LockSeatsRequest(
                    List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 9L),
                    "client-uuid-5"
            );

            Set<ConstraintViolation<LockSeatsRequest>> violations = validator.validate(request);
            assertFalse(violations.isEmpty());
            assertTrue(violations.stream().anyMatch(v -> v.getMessage().contains("tối đa 8 ghế")));
        }
    }
}
