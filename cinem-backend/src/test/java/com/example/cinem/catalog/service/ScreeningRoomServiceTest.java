package com.example.cinem.catalog.service;

import com.example.cinem.catalog.dto.CreateRoomRequest;
import com.example.cinem.catalog.dto.CreateRoomRequest.SeatSpec;
import com.example.cinem.catalog.dto.RoomDTO;
import com.example.cinem.catalog.dto.RoomMatrixDTO;
import com.example.cinem.catalog.dto.SeatDTO;
import com.example.cinem.catalog.dto.UpdateLayoutRequest;
import com.example.cinem.catalog.dto.UpdateLayoutRequest.SeatChange;
import com.example.cinem.catalog.dto.UpdateRoomRequest;
import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ScreeningRoomRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.impl.ScreeningRoomServiceImpl;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ScreeningRoomServiceTest {

    @Mock
    private ScreeningRoomRepository roomRepository;
    @Mock
    private PhysicalSeatRepository seatRepository;
    @Mock
    private ShowtimeRepository showtimeRepository;

    @InjectMocks
    private ScreeningRoomServiceImpl service;

    @BeforeEach
    void setUp() {
        Clock fixed = Clock.fixed(Instant.parse("2026-11-01T00:00:00Z"), ZoneOffset.UTC);
        ReflectionTestUtils.setField(service, "clock", fixed);
    }

    // ---- helpers ----

    private void stubSaves() {
        when(roomRepository.save(any(ScreeningRoom.class))).thenAnswer(inv -> {
            ScreeningRoom r = inv.getArgument(0);
            r.setId(1L);
            return r;
        });
        when(seatRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));
    }

    private static CreateRoomRequest createRequest(String name, int rows, int columns, SeatSpec... seats) {
        return new CreateRoomRequest(name, "ROOM_2D", rows, columns, List.of(seats));
    }

    private static ScreeningRoom room(String type, String status, int total) {
        return ScreeningRoom.builder().id(1L).name("Phòng 1").roomType(type).status(status).totalSeats(total).build();
    }

    private static PhysicalSeat seat(long id, String row, int col, String type) {
        return PhysicalSeat.builder()
                .id(id).room(ScreeningRoom.builder().id(1L).build()).seatRow(row).seatColumn(col)
                .seatCode(row + String.format("%02d", col))
                .seatType(type).isActive(!"BLOCKED".equals(type))
                .build();
    }

    /** A01..A0n, ids 11.., all STANDARD. */
    private static List<PhysicalSeat> rowOfSeats(int n) {
        List<PhysicalSeat> seats = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            seats.add(seat(10 + i, "A", i, "STANDARD"));
        }
        return seats;
    }

    private void stubLayout(List<PhysicalSeat> seats) {
        ScreeningRoom room = room("ROOM_2D", "ACTIVE", seats.size());
        when(roomRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(room));
        when(seatRepository.findByRoomIdOrderBySeatRowAscSeatColumnAsc(1L)).thenReturn(seats);
    }

    // ---- create ----

    @Test
    void create_generatesSeatGrid() {
        stubSaves();

        RoomMatrixDTO result = service.create(createRequest("Phòng mới", 2, 3));

        assertEquals(List.of("A01", "A02", "A03", "B01", "B02", "B03"),
                result.seats().stream().map(SeatDTO::seatCode).toList());
        assertEquals(2, result.rowCount());
        assertEquals(3, result.columnCount());
        assertEquals("2D", result.format());
        ArgumentCaptor<ScreeningRoom> room = ArgumentCaptor.forClass(ScreeningRoom.class);
        verify(roomRepository).save(room.capture());
        assertEquals(6, room.getValue().getTotalSeats());
        assertEquals("ACTIVE", room.getValue().getStatus());
    }

    @Test
    void create_blockedSeatsReduceTotal() {
        stubSaves();

        RoomMatrixDTO result = service.create(createRequest("Phòng mới", 2, 3,
                new SeatSpec("A", 1, "BLOCKED"), new SeatSpec("B", 3, "VIP")));

        ArgumentCaptor<ScreeningRoom> room = ArgumentCaptor.forClass(ScreeningRoom.class);
        verify(roomRepository).save(room.capture());
        assertEquals(5, room.getValue().getTotalSeats());
        assertEquals("BLOCKED", result.seats().get(0).seatType());
        assertEquals("VIP", result.seats().get(5).seatType());
        assertEquals(6, result.seats().size());
    }

    @Test
    void create_rejectsDuplicateNameIgnoringCase() {
        when(roomRepository.existsByNameIgnoreCase("phòng mới")).thenReturn(true);

        assertThrows(ConflictException.class, () -> service.create(createRequest("phòng mới", 2, 3)));
        verify(roomRepository, never()).save(any());
    }

    @Test
    void create_rejectsOutOfRangeGrid() {
        assertThrows(BadRequestException.class, () -> service.create(createRequest("A", 27, 3)));
        assertThrows(BadRequestException.class, () -> service.create(createRequest("A", 2, 31)));
        assertThrows(BadRequestException.class, () -> service.create(createRequest("A", 0, 3)));
        verify(roomRepository, never()).save(any());
    }

    @Test
    void create_rejectsAllBlocked() {
        BadRequestException ex = assertThrows(BadRequestException.class, () -> service.create(
                createRequest("Phòng mới", 1, 2, new SeatSpec("A", 1, "BLOCKED"), new SeatSpec("A", 2, "BLOCKED"))));

        assertEquals("Phòng phải có ít nhất một ghế hoạt động.", ex.getMessage());
        verify(roomRepository, never()).save(any());
    }

    // ---- layout ----

    @Test
    void layout_rejectsOddSweetboxRun() {
        stubLayout(rowOfSeats(3));

        BadRequestException ex = assertThrows(BadRequestException.class, () -> service.updateLayout(1L,
                new UpdateLayoutRequest(List.of(new SeatChange(11L, "SWEETBOX")))));

        assertEquals("Ghế Sweetbox phải là hai ghế liền nhau trong cùng hàng.", ex.getMessage());
        verify(seatRepository, never()).saveAll(any());
    }

    @Test
    void layout_rejectsSweetboxSplitByBlockedSeat() {
        stubLayout(rowOfSeats(3));

        BadRequestException ex = assertThrows(BadRequestException.class, () -> service.updateLayout(1L,
                new UpdateLayoutRequest(List.of(
                        new SeatChange(11L, "SWEETBOX"),
                        new SeatChange(12L, "BLOCKED"),
                        new SeatChange(13L, "SWEETBOX")))));

        assertEquals("Ghế Sweetbox phải là hai ghế liền nhau trong cùng hàng.", ex.getMessage());
    }

    @Test
    void layout_acceptsSweetboxPair() {
        stubLayout(rowOfSeats(3));
        when(seatRepository.findSeatCodesWithUpcomingTickets(anyList(), any(Instant.class))).thenReturn(List.of());
        when(seatRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        RoomMatrixDTO result = service.updateLayout(1L, new UpdateLayoutRequest(List.of(
                new SeatChange(11L, "SWEETBOX"), new SeatChange(12L, "SWEETBOX"))));

        assertEquals(List.of("SWEETBOX", "SWEETBOX", "STANDARD"),
                result.seats().stream().map(SeatDTO::seatType).toList());
    }

    @Test
    void layout_rejectsSeatFromAnotherRoom() {
        stubLayout(rowOfSeats(3));

        assertThrows(BadRequestException.class, () -> service.updateLayout(1L,
                new UpdateLayoutRequest(List.of(new SeatChange(999L, "VIP")))));
        verify(seatRepository, never()).saveAll(any());
    }

    @Test
    void layout_rejectsChangedSeatWithUpcomingTicket() {
        stubLayout(rowOfSeats(3));
        when(seatRepository.findSeatCodesWithUpcomingTickets(anyList(), any(Instant.class)))
                .thenReturn(List.of("A01"));

        ConflictException ex = assertThrows(ConflictException.class, () -> service.updateLayout(1L,
                new UpdateLayoutRequest(List.of(new SeatChange(11L, "VIP")))));

        assertTrue(ex.getMessage().contains("A01"));
        verify(seatRepository, never()).saveAll(any());
        verify(roomRepository, never()).save(any());
    }

    @Test
    void layout_keepsSeatIds() {
        List<PhysicalSeat> seats = rowOfSeats(3);
        stubLayout(seats);
        when(seatRepository.findSeatCodesWithUpcomingTickets(anyList(), any(Instant.class))).thenReturn(List.of());
        when(seatRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        RoomMatrixDTO result = service.updateLayout(1L, new UpdateLayoutRequest(List.of(
                new SeatChange(11L, "VIP"), new SeatChange(12L, "BLOCKED"))));

        assertEquals(List.of(11L, 12L, 13L), result.seats().stream().map(SeatDTO::id).toList());
        assertEquals("VIP", seats.get(0).getSeatType());
        assertTrue(seats.get(0).getIsActive());
        assertEquals("BLOCKED", seats.get(1).getSeatType());
        assertFalse(seats.get(1).getIsActive());
        ArgumentCaptor<ScreeningRoom> room = ArgumentCaptor.forClass(ScreeningRoom.class);
        verify(roomRepository).save(room.capture());
        assertEquals(2, room.getValue().getTotalSeats());
    }

    // ---- update / status ----

    @Test
    void update_rejectsTypeChangeWithUpcomingShowtimes() {
        ScreeningRoom room = room("ROOM_2D", "ACTIVE", 6);
        when(roomRepository.findById(1L)).thenReturn(Optional.of(room));
        when(showtimeRepository.countUpcomingByRoomId(eq(1L), any(Instant.class))).thenReturn(2L);

        assertThrows(ConflictException.class,
                () -> service.update(1L, new UpdateRoomRequest("Phòng 1", "ROOM_3D")));
        assertEquals("ROOM_2D", room.getRoomType());
    }

    @Test
    void update_renamesWithoutTypeChange() {
        ScreeningRoom room = room("ROOM_2D", "ACTIVE", 6);
        when(roomRepository.findById(1L)).thenReturn(Optional.of(room));

        RoomDTO dto = service.update(1L, new UpdateRoomRequest("  Phòng VIP  ", "ROOM_2D"));

        assertEquals("Phòng VIP", dto.name());
        verify(showtimeRepository, never()).countUpcomingByRoomId(any(), any());
    }

    @Test
    void status_rejectsMaintenanceWithUpcomingShowtimes() {
        ScreeningRoom room = room("ROOM_2D", "ACTIVE", 6);
        when(roomRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(room));
        when(showtimeRepository.countUpcomingByRoomId(eq(1L), any(Instant.class))).thenReturn(3L);

        ConflictException ex = assertThrows(ConflictException.class, () -> service.changeStatus(1L, "MAINTENANCE"));

        assertTrue(ex.getMessage().contains("3"));
        assertEquals("ACTIVE", room.getStatus());
    }

    @Test
    void status_allowsActivate() {
        ScreeningRoom room = room("ROOM_2D", "MAINTENANCE", 6);
        when(roomRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(room));

        RoomDTO dto = service.changeStatus(1L, "ACTIVE");

        assertEquals("ACTIVE", dto.status());
        assertEquals("ACTIVE", room.getStatus());
        verify(showtimeRepository, never()).countUpcomingByRoomId(any(), any());
    }
}
