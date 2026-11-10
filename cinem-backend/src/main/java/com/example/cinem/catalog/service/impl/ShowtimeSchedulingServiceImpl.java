package com.example.cinem.catalog.service.impl;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.dto.ScheduleItemDTO;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.MovieStatus;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.catalog.repository.ScreeningRoomRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.ShowtimeSchedulingService;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ShowtimeSchedulingServiceImpl implements ShowtimeSchedulingService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Duration BUFFER = Duration.ofMinutes(15);
    private static final LocalTime OPENING = LocalTime.of(8, 0);
    private static final LocalTime CLOSING = LocalTime.of(1, 0);
    private static final DateTimeFormatter HOUR_MINUTE = DateTimeFormatter.ofPattern("HH:mm");

    private final ShowtimeRepository showtimeRepository;
    private final ScreeningRoomRepository roomRepository;
    private final MovieRepository movieRepository;

    /** Not constructor-injected; tests replace it to control "now". */
    private Clock clock = Clock.systemUTC();

    @Override
    @Transactional(readOnly = true)
    public List<ScheduleItemDTO> schedule(LocalDate date) {
        Instant from = date.atStartOfDay(VIETNAM_ZONE).toInstant();
        Instant to = date.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();
        List<Showtime> showtimes = showtimeRepository.findStartingBetween(from, to);
        Set<Long> movieIds = showtimes.stream().map(s -> s.getMovie().getId()).collect(Collectors.toSet());
        Map<Long, String> titles = new HashMap<>();
        for (Movie movie : movieRepository.findAllById(movieIds)) {
            titles.put(movie.getId(), movie.getTitle());
        }
        return showtimes.stream()
                .map(s -> toItem(s, titles.getOrDefault(s.getMovie().getId(), "")))
                .toList();
    }

    @Override
    @Transactional
    public ScheduleItemDTO create(CreateShowtimeRequest request) {
        LocalDate date = request.date();
        LocalTime startOfDay = request.startTime().truncatedTo(ChronoUnit.MINUTES);
        Instant start = date.atTime(startOfDay).atZone(VIETNAM_ZONE).toInstant();
        if (!start.isAfter(Instant.now(clock))) {
            throw new BadRequestException("Không thể tạo suất chiếu trong quá khứ.");
        }
        if (startOfDay.isBefore(OPENING)) {
            throw new BadRequestException("Suất chiếu không được bắt đầu trước giờ mở cửa (08:00).");
        }

        // Lock the room first so two managers cannot both pass the conflict check for the same slot.
        ScreeningRoom room = roomRepository.findByIdForUpdate(request.roomId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phòng chiếu."));
        if (!"ACTIVE".equals(room.getStatus())) {
            throw new BadRequestException("Phòng đang bảo trì, không thể thêm suất chiếu.");
        }
        Movie movie = movieRepository.findById(request.movieId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim."));
        if (movie.getStatus() == MovieStatus.ARCHIVED) {
            throw new BadRequestException("Phim đã được lưu trữ, không thể thêm suất chiếu.");
        }
        if (movie.getStatus() == MovieStatus.COMING_SOON && movie.getReleaseDate().isAfter(date)) {
            throw new BadRequestException("Phim chưa đến ngày khởi chiếu ("
                    + movie.getReleaseDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) + ").");
        }
        if (!movie.getFormats().contains(room.format())) {
            throw new BadRequestException("Phim không có định dạng " + room.format() + " của phòng này.");
        }

        Instant end = start.plus(Duration.ofMinutes(movie.getDurationMinutes()));
        Instant blockedUntil = end.plus(BUFFER);
        Instant closing = date.plusDays(1).atTime(CLOSING).atZone(VIETNAM_ZONE).toInstant();
        if (blockedUntil.isAfter(closing)) {
            throw new BadRequestException("Suất chiếu phải kết thúc trước giờ đóng cửa (01:00).");
        }

        checkConflicts(room, start, Duration.ofMinutes(movie.getDurationMinutes()).plus(BUFFER), closing);

        Showtime saved = showtimeRepository.save(Showtime.builder()
                .movie(movie)
                .room(room)
                .startTime(start)
                .endTime(end)
                .basePrice(request.basePrice())
                .status("SCHEDULED")
                .build());
        return toItem(saved, movie.getTitle());
    }

    @Override
    @Transactional
    public ScheduleItemDTO cancel(Long id) {
        Showtime showtime = showtimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu."));
        if (!"CANCELLED".equals(showtime.getStatus())) {
            if (!showtime.getStartTime().isAfter(Instant.now(clock))) {
                throw new BadRequestException("Suất chiếu đã bắt đầu, không thể hủy.");
            }
            long tickets = showtimeRepository.countActiveTickets(id);
            if (tickets > 0) {
                throw new ConflictException("Suất chiếu đã bán " + tickets
                        + " vé nên chưa thể hủy. Chức năng hủy khẩn cấp sẽ được bổ sung sau.");
            }
            showtime.setStatus("CANCELLED");
            showtimeRepository.save(showtime);
        }
        return toItem(showtime, titleOf(showtime.getMovie().getId()));
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /**
     * A showtime occupies its room from start until end plus the buffer. Rejects a new block
     * [start, start + blockLength) that overlaps an active showtime, and names the earliest start that fits.
     */
    private void checkConflicts(ScreeningRoom room, Instant start, Duration blockLength, Instant closing) {
        List<Showtime> active = showtimeRepository.findActiveInRoomEndingAfter(room.getId(), start.minus(BUFFER));
        Instant candidate = start;
        Showtime first = null;
        // Sorted by start time, so one forward pass also walks past chained back-to-back showtimes.
        for (Showtime other : active) {
            Instant otherBlockedUntil = other.getEndTime().plus(BUFFER);
            boolean overlaps = other.getStartTime().isBefore(candidate.plus(blockLength))
                    && candidate.isBefore(otherBlockedUntil);
            if (overlaps) {
                if (first == null) {
                    first = other;
                }
                candidate = otherBlockedUntil;
            }
        }
        if (first != null) {
            boolean fitsToday = !candidate.plus(blockLength).isAfter(closing);
            String suggestion = fitsToday
                    ? "Giờ bắt đầu sớm nhất có thể: " + formatTime(candidate) + "."
                    : "Không còn khung giờ trống phù hợp sau giờ này trong ngày.";
            throw new ConflictException("Phòng '" + room.getName() + "' đã có suất chiếu '"
                    + titleOf(first.getMovie().getId()) + "' (" + formatTime(first.getStartTime()) + " - "
                    + formatTime(first.getEndTime()) + ") trùng khung giờ này. " + suggestion);
        }
    }

    private String titleOf(Long movieId) {
        return movieRepository.findById(movieId).map(Movie::getTitle).orElse("");
    }

    private static String formatTime(Instant instant) {
        return instant.atZone(VIETNAM_ZONE).format(HOUR_MINUTE);
    }

    private static ScheduleItemDTO toItem(Showtime s, String movieTitle) {
        return new ScheduleItemDTO(
                s.getId(), s.getMovie().getId(), movieTitle, s.getRoom().getId(), s.getRoom().getName(),
                s.getRoom().format(), s.getStartTime(), s.getEndTime(), s.getEndTime().plus(BUFFER),
                s.getBasePrice(), s.getStatus());
    }
}
