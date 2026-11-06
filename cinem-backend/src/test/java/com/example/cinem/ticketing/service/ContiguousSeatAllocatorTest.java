package com.example.cinem.ticketing.service;

import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;

class ContiguousSeatAllocatorTest {

    private ContiguousSeatAllocator allocator;
    private ScreeningRoom room;

    @BeforeEach
    void setUp() {
        allocator = new ContiguousSeatAllocator();
        room = ScreeningRoom.builder().id(1L).name("Room 1").build();
    }

    private PhysicalSeat createSeat(long id, String row, int col, String type) {
        return PhysicalSeat.builder()
                .id(id)
                .room(room)
                .seatRow(row)
                .seatColumn(col)
                .seatCode(row + String.format("%02d", col))
                .seatType(type)
                .isActive(true)
                .build();
    }

    private List<PhysicalSeat> generateStandardGrid(int rowCount, int colCount) {
        List<PhysicalSeat> seats = new ArrayList<>();
        long id = 1L;
        for (int r = 0; r < rowCount; r++) {
            String row = String.valueOf((char) ('A' + r));
            String type = (r >= 2 && r <= 4) ? "VIP" : "STANDARD";
            for (int c = 1; c <= colCount; c++) {
                seats.add(createSeat(id++, row, c, type));
            }
        }
        return seats;
    }

    @Test
    @DisplayName("Should allocate contiguous seats in optimal center row closest to center column")
    void allocatesInOptimalCenterRow() {
        // 6 rows (A..F), 10 columns
        List<PhysicalSeat> allSeats = generateStandardGrid(6, 10);

        Optional<List<PhysicalSeat>> result = allocator.findBestCluster(
                allSeats,
                Collections.emptySet(),
                Collections.emptyMap(),
                "client-1",
                4,
                "ANY"
        );

        assertThat(result).isPresent();
        List<PhysicalSeat> cluster = result.get();
        assertThat(cluster).hasSize(4);

        // Optimal row index for 6 rows (~60%) is row D (index 3)
        assertThat(cluster.get(0).getSeatRow()).isEqualTo("D");
        // Center of 10 cols is 5.5, so columns 4, 5, 6, 7 are optimal
        assertThat(cluster.stream().map(PhysicalSeat::getSeatColumn).toList())
                .containsExactly(4, 5, 6, 7);
    }

    @Test
    @DisplayName("Should avoid physical aisle gaps and not allocate across missing columns")
    void avoidsAisleGaps() {
        // Row D has aisle between col 4 and 6 (col 5 missing)
        List<PhysicalSeat> seats = new ArrayList<>();
        long id = 1L;
        for (int col : List.of(1, 2, 3, 4, 6, 7, 8, 9)) {
            seats.add(createSeat(id++, "D", col, "STANDARD"));
        }

        Optional<List<PhysicalSeat>> result = allocator.findBestCluster(
                seats,
                Collections.emptySet(),
                Collections.emptyMap(),
                "client-1",
                4,
                "STANDARD"
        );

        assertThat(result).isPresent();
        List<PhysicalSeat> cluster = result.get();
        assertThat(cluster).hasSize(4);
        List<Integer> cols = cluster.stream().map(PhysicalSeat::getSeatColumn).toList();
        assertThat(cols.equals(List.of(1, 2, 3, 4)) || cols.equals(List.of(6, 7, 8, 9))).isTrue();
    }

    @Test
    @DisplayName("Should skip booked seats and held seats in Redis and find next best row")
    void skipsBookedAndHeldSeats() {
        // 4 rows (A, B, C, D), 8 columns
        List<PhysicalSeat> seats = generateStandardGrid(4, 8);

        // Let's mark row C cols 3, 4 as BOOKED in DB
        PhysicalSeat c3 = seats.stream().filter(s -> s.getSeatRow().equals("C") && s.getSeatColumn() == 3).findFirst().orElseThrow();
        PhysicalSeat c4 = seats.stream().filter(s -> s.getSeatRow().equals("C") && s.getSeatColumn() == 4).findFirst().orElseThrow();
        Set<Long> bookedSeatIds = Set.of(c3.getId(), c4.getId());

        // Let's mark row C col 5 as HELD by another user in Redis
        PhysicalSeat c5 = seats.stream().filter(s -> s.getSeatRow().equals("C") && s.getSeatColumn() == 5).findFirst().orElseThrow();
        Map<Long, String> activeLocks = Map.of(c5.getId(), "other-user-token");

        // Request 5 seats
        Optional<List<PhysicalSeat>> result = allocator.findBestCluster(
                seats,
                bookedSeatIds,
                activeLocks,
                "my-token",
                5,
                "ANY"
        );

        assertThat(result).isPresent();
        List<PhysicalSeat> cluster = result.get();
        assertThat(cluster).hasSize(5);
        // Row C cannot accommodate 5 contiguous seats because cols 3, 4, 5 are unavailable
        assertThat(cluster.get(0).getSeatRow()).isNotEqualTo("C");
    }

    @Test
    @DisplayName("Should respect preferred seat type when specified")
    void respectsPreferredSeatType() {
        // Row A: STANDARD, Row B: VIP, Row C: VIP, Row D: STANDARD
        List<PhysicalSeat> seats = generateStandardGrid(4, 8);

        Optional<List<PhysicalSeat>> result = allocator.findBestCluster(
                seats,
                Collections.emptySet(),
                Collections.emptyMap(),
                "client-1",
                4,
                "VIP"
        );

        assertThat(result).isPresent();
        List<PhysicalSeat> cluster = result.get();
        assertThat(cluster).hasSize(4);
        assertThat(cluster).allMatch(s -> "VIP".equalsIgnoreCase(s.getSeatType()));
    }

    @Test
    @DisplayName("Should return empty when no row has enough contiguous seats")
    void returnsEmptyWhenNotEnoughContiguousSeats() {
        List<PhysicalSeat> seats = new ArrayList<>();
        // Row A: only 2 seats
        seats.add(createSeat(1L, "A", 1, "STANDARD"));
        seats.add(createSeat(2L, "A", 2, "STANDARD"));
        // Row B: only 3 seats
        seats.add(createSeat(3L, "B", 1, "STANDARD"));
        seats.add(createSeat(4L, "B", 2, "STANDARD"));
        seats.add(createSeat(5L, "B", 3, "STANDARD"));

        // Request 4 seats
        Optional<List<PhysicalSeat>> result = allocator.findBestCluster(
                seats,
                Collections.emptySet(),
                Collections.emptyMap(),
                "client-1",
                4,
                "ANY"
        );

        assertThat(result).isEmpty();
    }

    @Test
    @DisplayName("Should allow seats already held by the same clientToken")
    void allowsSeatsHeldBySameClientToken() {
        List<PhysicalSeat> seats = generateStandardGrid(3, 6);
        // Mark seats D03, D04 held by "my-token"
        PhysicalSeat b3 = seats.stream().filter(s -> s.getSeatRow().equals("B") && s.getSeatColumn() == 3).findFirst().orElseThrow();
        PhysicalSeat b4 = seats.stream().filter(s -> s.getSeatRow().equals("B") && s.getSeatColumn() == 4).findFirst().orElseThrow();
        Map<Long, String> activeLocks = Map.of(b3.getId(), "my-token", b4.getId(), "my-token");

        Optional<List<PhysicalSeat>> result = allocator.findBestCluster(
                seats,
                Collections.emptySet(),
                activeLocks,
                "my-token",
                4,
                "ANY"
        );

        assertThat(result).isPresent();
        List<PhysicalSeat> cluster = result.get();
        assertThat(cluster).hasSize(4);
        assertThat(cluster).contains(b3, b4);
    }
}
