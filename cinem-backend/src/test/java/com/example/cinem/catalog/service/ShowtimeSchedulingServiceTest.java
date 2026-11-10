package com.example.cinem.catalog.service;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.dto.ScheduleItemDTO;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.MovieStatus;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.catalog.repository.ScreeningRoomRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.impl.ShowtimeSchedulingServiceImpl;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShowtimeSchedulingServiceTest {

    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final LocalDate DAY = LocalDate.of(2026, 11, 2);

    @Mock
    private ShowtimeRepository showtimeRepository;
    @Mock
    private ScreeningRoomRepository roomRepository;
    @Mock
    private MovieRepository movieRepository;

    @InjectMocks
    private ShowtimeSchedulingServiceImpl service;

    private ScreeningRoom room;
    private Movie movie;

    @BeforeEach
    void setUp() {
        // 2026-11-01 07:00 in Ho Chi Minh City.
        Clock fixed = Clock.fixed(Instant.parse("2026-11-01T00:00:00Z"), ZoneOffset.UTC);
        ReflectionTestUtils.setField(service, "clock", fixed);

        room = ScreeningRoom.builder().id(1L).name("Phòng 1").roomType("ROOM_2D")
                .status("ACTIVE").totalSeats(30).build();
        movie = movie(10L, "Dune", 125, MovieStatus.NOW_SHOWING, LocalDate.of(2026, 10, 1), Set.of("2D", "IMAX"));

        lenient().when(roomRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(room));
        lenient().when(movieRepository.findById(10L)).thenReturn(Optional.of(movie));
        lenient().when(showtimeRepository.save(any(Showtime.class))).thenAnswer(inv -> {
            Showtime s = inv.getArgument(0);
            s.setId(100L);
            return s;
        });
    }

    // ---- helpers ----

    private static Movie movie(long id, String title, int minutes, MovieStatus status, LocalDate release,
                               Set<String> formats) {
        return Movie.builder().id(id).title(title).durationMinutes(minutes).status(status)
                .releaseDate(release).formats(formats).build();
    }

    private static Instant at(LocalDate date, int hour, int minute) {
        return LocalDateTime.of(date, LocalTime.of(hour, minute)).atZone(VN).toInstant();
    }

    private static Instant at(int hour, int minute) {
        return at(DAY, hour, minute);
    }

    private static CreateShowtimeRequest request(int hour, int minute) {
        return new CreateShowtimeRequest(10L, 1L, DAY, LocalTime.of(hour, minute), 90000);
    }

    private Showtime existing(long id, long movieId, Instant start, Instant end) {
        return Showtime.builder().id(id).movie(Movie.builder().id(movieId).build()).room(room).startTime(start).endTime(end)
                .basePrice(90000).status("SCHEDULED").build();
    }

    private void stubOtherMovie() {
        lenient().when(movieRepository.findById(20L))
                .thenReturn(Optional.of(movie(20L, "Avatar", 162, MovieStatus.NOW_SHOWING,
                        LocalDate.of(2026, 10, 1), Set.of("2D"))));
    }

    private void stubExisting(Showtime... showtimes) {
        when(showtimeRepository.findActiveInRoomEndingAfter(eq(1L), any(Instant.class)))
                .thenReturn(List.of(showtimes));
    }

    // ---- create: times ----

    @Test
    void create_computesEndTimeFromDuration() {
        ScheduleItemDTO dto = service.create(request(14, 0));

        assertEquals(at(14, 0), dto.startTime());
        assertEquals(at(16, 5), dto.endTime());
        assertEquals(at(16, 20), dto.blockedUntil());
        assertEquals("SCHEDULED", dto.status());
        assertEquals("Dune", dto.movieTitle());
        assertEquals("Phòng 1", dto.roomName());
        assertEquals("2D", dto.format());
        assertEquals(100L, dto.id());
    }

    @Test
    void create_rejectsPastStart() {
        CreateShowtimeRequest past = new CreateShowtimeRequest(10L, 1L, LocalDate.of(2026, 10, 31),
                LocalTime.of(8, 0), 90000);

        assertThrows(BadRequestException.class, () -> service.create(past));
        verify(showtimeRepository, never()).save(any());
    }

    @Test
    void create_rejectsBeforeOpening() {
        assertThrows(BadRequestException.class, () -> service.create(request(7, 59)));
        verify(showtimeRepository, never()).save(any());
    }

    @Test
    void create_allowsEndingAtClosing() {
        // 22:00 + 165 min = 00:45, blocked until exactly 01:00 next day.
        movie.setDurationMinutes(165);

        ScheduleItemDTO dto = service.create(request(22, 0));

        assertEquals(at(DAY.plusDays(1), 1, 0), dto.blockedUntil());
    }

    @Test
    void create_rejectsAfterClosing() {
        movie.setDurationMinutes(166);

        BadRequestException ex = assertThrows(BadRequestException.class, () -> service.create(request(22, 0)));

        assertEquals("Suất chiếu phải kết thúc trước giờ đóng cửa (01:00).", ex.getMessage());
    }

    // ---- create: room and movie rules ----

    @Test
    void create_rejectsRoomInMaintenance() {
        room.setStatus("MAINTENANCE");

        assertThrows(BadRequestException.class, () -> service.create(request(14, 0)));
        verify(showtimeRepository, never()).save(any());
    }

    @Test
    void create_rejectsArchivedMovie() {
        movie.setStatus(MovieStatus.ARCHIVED);

        assertThrows(BadRequestException.class, () -> service.create(request(14, 0)));
    }

    @Test
    void create_rejectsComingSoonBeforeRelease() {
        movie.setStatus(MovieStatus.COMING_SOON);
        movie.setReleaseDate(DAY.plusDays(1));

        assertThrows(BadRequestException.class, () -> service.create(request(14, 0)));
    }

    @Test
    void create_allowsComingSoonFromRelease() {
        movie.setStatus(MovieStatus.COMING_SOON);
        movie.setReleaseDate(DAY);

        ScheduleItemDTO dto = service.create(request(14, 0));

        assertEquals("SCHEDULED", dto.status());
    }

    @Test
    void create_rejectsFormatMovieDoesNotHave() {
        room.setRoomType("ROOM_IMAX");
        movie.setFormats(Set.of("2D"));

        assertThrows(BadRequestException.class, () -> service.create(request(14, 0)));
    }

    // ---- create: conflicts ----

    @Test
    void create_conflictNamesMovieAndEarliestStart() {
        stubOtherMovie();
        stubExisting(existing(1, 20L, at(13, 0), at(15, 55)));

        ConflictException ex = assertThrows(ConflictException.class, () -> service.create(request(14, 0)));

        assertTrue(ex.getMessage().contains("Avatar"));
        assertTrue(ex.getMessage().contains("16:10"));
        verify(showtimeRepository, never()).save(any());
    }

    @Test
    void create_earliestStartSkipsChainedShowtimes() {
        stubOtherMovie();
        stubExisting(
                existing(1, 20L, at(13, 0), at(15, 55)),   // blocked until 16:10
                existing(2, 20L, at(16, 10), at(17, 55)),  // back to back, blocked until 18:10
                existing(3, 20L, at(18, 10), at(19, 40))); // blocked until 19:55

        ConflictException ex = assertThrows(ConflictException.class, () -> service.create(request(14, 0)));

        assertTrue(ex.getMessage().contains("19:55"));
    }

    @Test
    void create_saysNoSlotLeftWhenDayIsFull() {
        stubOtherMovie();
        stubExisting(existing(1, 20L, at(19, 0), at(23, 50))); // blocked until 00:05

        ConflictException ex = assertThrows(ConflictException.class, () -> service.create(request(20, 0)));

        assertTrue(ex.getMessage().contains("Không còn khung giờ trống"));
        assertFalse(ex.getMessage().contains("00:05"));
    }

    @Test
    void create_allowsStartExactlyAtBlockedUntil() {
        // Existing ends 13:45, blocked until 14:00.
        stubExisting(existing(1, 20L, at(11, 0), at(13, 45)));

        ScheduleItemDTO dto = service.create(request(14, 0));

        assertEquals(at(14, 0), dto.startTime());
    }

    @Test
    void create_rejectsStartOneMinuteBeforeBlockedUntil() {
        stubOtherMovie();
        stubExisting(existing(1, 20L, at(11, 0), at(13, 45)));

        assertThrows(ConflictException.class, () -> service.create(request(13, 59)));
    }

    @Test
    void create_allowsNextShowtimeStartingExactlyAtOurBlockedUntil() {
        // New block is 14:00-16:20, existing starts 16:20.
        stubExisting(existing(1, 20L, at(16, 20), at(18, 0)));

        ScheduleItemDTO dto = service.create(request(14, 0));

        assertEquals(at(16, 20), dto.blockedUntil());
    }

    @Test
    void create_locksRoomBeforeCheckingConflicts() {
        service.create(request(14, 0));

        InOrder order = inOrder(roomRepository, showtimeRepository);
        order.verify(roomRepository).findByIdForUpdate(1L);
        order.verify(showtimeRepository).findActiveInRoomEndingAfter(eq(1L), any(Instant.class));
        order.verify(showtimeRepository).save(any(Showtime.class));
    }

    // ---- cancel ----

    @Test
    void cancel_setsCancelled() {
        Showtime st = existing(100L, 10L, at(DAY.plusDays(1), 14, 0), at(DAY.plusDays(1), 16, 5));
        when(showtimeRepository.findById(100L)).thenReturn(Optional.of(st));
        when(showtimeRepository.countActiveTickets(100L)).thenReturn(0L);

        ScheduleItemDTO dto = service.cancel(100L);

        assertEquals("CANCELLED", dto.status());
        assertEquals("CANCELLED", st.getStatus());
    }

    @Test
    void cancel_rejectsStartedShowtime() {
        Showtime st = existing(100L, 10L, Instant.parse("2026-10-31T10:00:00Z"),
                Instant.parse("2026-10-31T12:00:00Z"));
        when(showtimeRepository.findById(100L)).thenReturn(Optional.of(st));

        assertThrows(BadRequestException.class, () -> service.cancel(100L));
        assertEquals("SCHEDULED", st.getStatus());
    }

    @Test
    void cancel_rejectsShowtimeWithTickets() {
        Showtime st = existing(100L, 10L, at(DAY.plusDays(1), 14, 0), at(DAY.plusDays(1), 16, 5));
        when(showtimeRepository.findById(100L)).thenReturn(Optional.of(st));
        when(showtimeRepository.countActiveTickets(anyLong())).thenReturn(4L);

        assertThrows(ConflictException.class, () -> service.cancel(100L));
        assertEquals("SCHEDULED", st.getStatus());
    }
}
