package com.example.cinem.catalog.service.impl;

import com.example.cinem.catalog.dto.CreateRoomRequest;
import com.example.cinem.catalog.dto.RoomDTO;
import com.example.cinem.catalog.dto.RoomMatrixDTO;
import com.example.cinem.catalog.dto.SeatDTO;
import com.example.cinem.catalog.dto.UpdateLayoutRequest;
import com.example.cinem.catalog.dto.UpdateRoomRequest;
import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ScreeningRoomRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.ScreeningRoomService;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class ScreeningRoomServiceImpl implements ScreeningRoomService {

    private static final int MAX_ROWS = 26;
    private static final int MAX_COLUMNS = 30;
    private static final Set<String> ROOM_TYPES = Set.of("ROOM_2D", "ROOM_3D", "ROOM_IMAX");
    private static final Set<String> ROOM_STATUSES = Set.of("ACTIVE", "MAINTENANCE");
    private static final Set<String> SEAT_TYPES = Set.of("STANDARD", "VIP", "SWEETBOX", "BLOCKED");
    private static final String BLOCKED = "BLOCKED";
    private static final String SWEETBOX = "SWEETBOX";

    private final ScreeningRoomRepository roomRepository;
    private final PhysicalSeatRepository seatRepository;
    private final ShowtimeRepository showtimeRepository;

    /** Not constructor-injected; tests replace it to control "now". */
    private Clock clock = Clock.systemUTC();

    // ------------------------------------------------------------------
    // Read
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public List<RoomDTO> list() {
        Map<Long, int[]> sizes = new HashMap<>();
        for (Object[] row : seatRepository.findGridSizes()) {
            sizes.put(((Number) row[0]).longValue(), new int[]{
                    ((String) row[1]).charAt(0) - 'A' + 1, ((Number) row[2]).intValue()});
        }
        return roomRepository.findAllByOrderByNameAsc().stream()
                .map(r -> {
                    int[] size = sizes.getOrDefault(r.getId(), new int[]{0, 0});
                    return new RoomDTO(r.getId(), r.getName(), r.getRoomType(), r.format(),
                            r.getTotalSeats(), r.getStatus(), size[0], size[1]);
                })
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RoomMatrixDTO matrix(Long id) {
        ScreeningRoom room = roomRepository.findById(id).orElseThrow(ScreeningRoomServiceImpl::roomNotFound);
        return toMatrix(room, seatRepository.findByRoomIdOrderBySeatRowAscSeatColumnAsc(id));
    }

    // ------------------------------------------------------------------
    // Management
    // ------------------------------------------------------------------

    @Override
    @Transactional
    public RoomMatrixDTO create(CreateRoomRequest request) {
        String name = cleanName(request.name());
        requireRoomType(request.roomType());
        if (request.rows() == null || request.rows() < 1 || request.rows() > MAX_ROWS
                || request.columns() == null || request.columns() < 1 || request.columns() > MAX_COLUMNS) {
            throw new BadRequestException("Số hàng phải từ 1 đến 26 và số cột phải từ 1 đến 30.");
        }
        int rows = request.rows();
        int columns = request.columns();
        if (roomRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Tên phòng '" + name + "' đã tồn tại.");
        }

        Map<String, String> overrides = readOverrides(request.seats(), rows, columns);
        List<PhysicalSeat> seats = new ArrayList<>();
        for (int r = 0; r < rows; r++) {
            String rowLabel = String.valueOf((char) ('A' + r));
            for (int c = 1; c <= columns; c++) {
                String type = overrides.getOrDefault(rowLabel + c, "STANDARD");
                seats.add(PhysicalSeat.builder()
                        .seatRow(rowLabel)
                        .seatColumn(c)
                        .seatCode(rowLabel + String.format("%02d", c))
                        .seatType(type)
                        .active(!BLOCKED.equals(type))
                        .build());
            }
        }
        validateLayout(seats, PhysicalSeat::getSeatType);

        ScreeningRoom room = ScreeningRoom.builder()
                .name(name)
                .roomType(request.roomType())
                .status("ACTIVE")
                .totalSeats(countActive(seats, PhysicalSeat::getSeatType))
                .build();
        ScreeningRoom saved = roomRepository.save(room);
        seats.forEach(s -> s.setRoomId(saved.getId()));
        seatRepository.saveAll(seats);
        return toMatrix(saved, seats);
    }

    @Override
    @Transactional
    public RoomDTO update(Long id, UpdateRoomRequest request) {
        ScreeningRoom room = roomRepository.findById(id).orElseThrow(ScreeningRoomServiceImpl::roomNotFound);
        String name = cleanName(request.name());
        requireRoomType(request.roomType());
        if (roomRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException("Tên phòng '" + name + "' đã tồn tại.");
        }
        if (!request.roomType().equals(room.getRoomType())) {
            long upcoming = showtimeRepository.countUpcomingByRoomId(id, Instant.now(clock));
            if (upcoming > 0) {
                throw new ConflictException("Phòng đang có " + upcoming
                        + " suất chiếu sắp tới nên không thể đổi loại phòng. Hãy hủy các suất chiếu trước.");
            }
        }
        room.setName(name);
        room.setRoomType(request.roomType());
        roomRepository.save(room);
        return toDto(room, seatRepository.findByRoomIdOrderBySeatRowAscSeatColumnAsc(id));
    }

    @Override
    @Transactional
    public RoomMatrixDTO updateLayout(Long id, UpdateLayoutRequest request) {
        ScreeningRoom room = roomRepository.findByIdForUpdate(id).orElseThrow(ScreeningRoomServiceImpl::roomNotFound);
        List<PhysicalSeat> seats = seatRepository.findByRoomIdOrderBySeatRowAscSeatColumnAsc(id);
        Map<Long, PhysicalSeat> byId = new HashMap<>();
        seats.forEach(s -> byId.put(s.getId(), s));

        Map<Long, String> newTypes = new LinkedHashMap<>();
        for (UpdateLayoutRequest.SeatChange change : request.seats()) {
            if (!byId.containsKey(change.id())) {
                throw new BadRequestException("Ghế có mã " + change.id() + " không thuộc phòng này.");
            }
            if (change.seatType() == null || !SEAT_TYPES.contains(change.seatType())) {
                throw new BadRequestException("Loại ghế phải là STANDARD, VIP, SWEETBOX hoặc BLOCKED.");
            }
            newTypes.put(change.id(), change.seatType());
        }
        Function<PhysicalSeat, String> typeOf = s -> newTypes.getOrDefault(s.getId(), s.getSeatType());
        validateLayout(seats, typeOf);

        List<PhysicalSeat> changed = seats.stream()
                .filter(s -> !typeOf.apply(s).equals(s.getSeatType()))
                .toList();
        if (changed.isEmpty()) {
            return toMatrix(room, seats);
        }
        List<String> withTickets = seatRepository.findSeatCodesWithUpcomingTickets(
                changed.stream().map(PhysicalSeat::getId).toList(), Instant.now(clock));
        if (!withTickets.isEmpty()) {
            throw new ConflictException("Ghế " + String.join(", ", withTickets)
                    + " đã có vé cho suất chiếu sắp tới nên không thể thay đổi.");
        }

        for (PhysicalSeat seat : changed) {
            String type = typeOf.apply(seat);
            seat.setSeatType(type);
            seat.setActive(!BLOCKED.equals(type));
        }
        seatRepository.saveAll(changed);
        room.setTotalSeats(countActive(seats, PhysicalSeat::getSeatType));
        roomRepository.save(room);
        return toMatrix(room, seats);
    }

    @Override
    @Transactional
    public RoomDTO changeStatus(Long id, String status) {
        if (status == null || !ROOM_STATUSES.contains(status)) {
            throw new BadRequestException("Trạng thái phải là ACTIVE hoặc MAINTENANCE.");
        }
        ScreeningRoom room = roomRepository.findByIdForUpdate(id).orElseThrow(ScreeningRoomServiceImpl::roomNotFound);
        if ("MAINTENANCE".equals(status) && !status.equals(room.getStatus())) {
            long upcoming = showtimeRepository.countUpcomingByRoomId(id, Instant.now(clock));
            if (upcoming > 0) {
                throw new ConflictException("Phòng đang có " + upcoming
                        + " suất chiếu sắp tới nên không thể chuyển sang bảo trì. Hãy hủy các suất chiếu trước.");
            }
        }
        room.setStatus(status);
        roomRepository.save(room);
        return toDto(room, seatRepository.findByRoomIdOrderBySeatRowAscSeatColumnAsc(id));
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /** Non-standard seats of a create request keyed by row label plus column, for example "A3". */
    private static Map<String, String> readOverrides(List<CreateRoomRequest.SeatSpec> specs, int rows, int columns) {
        Map<String, String> overrides = new HashMap<>();
        if (specs == null) {
            return overrides;
        }
        Set<String> seen = new HashSet<>();
        for (CreateRoomRequest.SeatSpec spec : specs) {
            String row = spec.seatRow() == null ? "" : spec.seatRow().trim().toUpperCase();
            Integer column = spec.seatColumn();
            if (row.length() != 1 || row.charAt(0) < 'A' || row.charAt(0) >= 'A' + rows
                    || column == null || column < 1 || column > columns) {
                throw new BadRequestException("Ghế " + row + (column == null ? "" : column)
                        + " nằm ngoài sơ đồ phòng.");
            }
            if (spec.seatType() == null || !SEAT_TYPES.contains(spec.seatType())) {
                throw new BadRequestException("Loại ghế phải là STANDARD, VIP, SWEETBOX hoặc BLOCKED.");
            }
            String key = row + column;
            if (!seen.add(key)) {
                throw new BadRequestException("Ghế " + row + String.format("%02d", column) + " bị khai báo nhiều lần.");
            }
            overrides.put(key, spec.seatType());
        }
        return overrides;
    }

    /**
     * Checks the final layout: at least one active seat, and every run of adjacent SWEETBOX seats in a row
     * has an even length. {@code seats} must be sorted by row, then column.
     */
    private static void validateLayout(List<PhysicalSeat> seats, Function<PhysicalSeat, String> typeOf) {
        if (countActive(seats, typeOf) == 0) {
            throw new BadRequestException("Phòng phải có ít nhất một ghế hoạt động.");
        }
        PhysicalSeat previous = null;
        int run = 0;
        for (PhysicalSeat seat : seats) {
            if (SWEETBOX.equals(typeOf.apply(seat))) {
                boolean continues = previous != null
                        && SWEETBOX.equals(typeOf.apply(previous))
                        && previous.getSeatRow().equals(seat.getSeatRow())
                        && previous.getSeatColumn() + 1 == seat.getSeatColumn();
                if (continues) {
                    run++;
                } else {
                    requireEvenRun(run);
                    run = 1;
                }
            } else {
                requireEvenRun(run);
                run = 0;
            }
            previous = seat;
        }
        requireEvenRun(run);
    }

    private static void requireEvenRun(int run) {
        if (run % 2 != 0) {
            throw new BadRequestException("Ghế Sweetbox phải là hai ghế liền nhau trong cùng hàng.");
        }
    }

    private static int countActive(List<PhysicalSeat> seats, Function<PhysicalSeat, String> typeOf) {
        return (int) seats.stream().filter(s -> !BLOCKED.equals(typeOf.apply(s))).count();
    }

    private static String cleanName(String name) {
        String clean = name == null ? "" : name.trim();
        if (clean.isEmpty()) {
            throw new BadRequestException("Tên phòng không được để trống.");
        }
        if (clean.length() > 100) {
            throw new BadRequestException("Tên phòng tối đa 100 ký tự.");
        }
        return clean;
    }

    private static void requireRoomType(String roomType) {
        if (roomType == null || !ROOM_TYPES.contains(roomType)) {
            throw new BadRequestException("Loại phòng phải là ROOM_2D, ROOM_3D hoặc ROOM_IMAX.");
        }
    }

    private static ResourceNotFoundException roomNotFound() {
        return new ResourceNotFoundException("Không tìm thấy phòng chiếu.");
    }

    private static int rowCount(List<PhysicalSeat> seats) {
        return seats.stream().mapToInt(s -> s.getSeatRow().charAt(0) - 'A' + 1).max().orElse(0);
    }

    private static int columnCount(List<PhysicalSeat> seats) {
        return seats.stream().mapToInt(PhysicalSeat::getSeatColumn).max().orElse(0);
    }

    private static RoomDTO toDto(ScreeningRoom room, List<PhysicalSeat> seats) {
        return new RoomDTO(room.getId(), room.getName(), room.getRoomType(), room.format(),
                room.getTotalSeats(), room.getStatus(), rowCount(seats), columnCount(seats));
    }

    private static RoomMatrixDTO toMatrix(ScreeningRoom room, List<PhysicalSeat> seats) {
        List<SeatDTO> items = seats.stream()
                .map(s -> new SeatDTO(s.getId(), s.getSeatRow(), s.getSeatColumn(), s.getSeatCode(), s.getSeatType()))
                .toList();
        return new RoomMatrixDTO(room.getId(), room.getName(), room.getRoomType(), room.format(),
                room.getStatus(), rowCount(seats), columnCount(seats), items);
    }
}
