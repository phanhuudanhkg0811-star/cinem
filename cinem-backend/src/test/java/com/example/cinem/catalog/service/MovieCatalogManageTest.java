package com.example.cinem.catalog.service;

import com.example.cinem.catalog.dto.GenreDTO;
import com.example.cinem.catalog.dto.MovieRequest;
import com.example.cinem.catalog.entity.AgeRating;
import com.example.cinem.catalog.entity.Genre;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.MovieStatus;
import com.example.cinem.catalog.event.MovieChangedEvent;
import com.example.cinem.catalog.repository.GenreRepository;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.impl.MovieCatalogServiceImpl;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MovieCatalogManageTest {

    private static final LocalDate RELEASE = LocalDate.of(2026, 12, 1);

    @Mock
    private MovieRepository movieRepository;
    @Mock
    private GenreRepository genreRepository;
    @Mock
    private ShowtimeRepository showtimeRepository;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private MovieCatalogServiceImpl service;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(service, "clock",
                Clock.fixed(Instant.parse("2026-11-01T00:00:00Z"), ZoneOffset.UTC));
    }

    private static MovieRequest request(int duration, List<Integer> genreIds, MovieStatus status) {
        return new MovieRequest("  Phim Mới  ", "Tóm tắt", duration, RELEASE, genreIds, List.of("2D", "IMAX"),
                AgeRating.T13, "Tiếng Anh", "Tiếng Việt", "Đạo diễn", "Diễn viên",
                "https://example.com/p.jpg", null, null, status);
    }

    private static Movie existing(long id, MovieStatus status, int duration) {
        return Movie.builder().id(id).title("Phim Cũ").durationMinutes(duration).releaseDate(RELEASE)
                .status(status).genres(new HashSet<>()).formats(new HashSet<>(Set.of("2D"))).build();
    }

    private static Genre genre(int id, String name) {
        return Genre.builder().id(id).name(name).slug(name.toLowerCase()).build();
    }

    // ---- create ----

    @Test
    void create_rejectsDuplicate() {
        when(movieRepository.existsDuplicate("Phim Mới", RELEASE, null)).thenReturn(true);

        ConflictException ex = assertThrows(ConflictException.class,
                () -> service.create(request(120, List.of(1), null), 9L));

        assertEquals("Phim này đã tồn tại trong danh mục.", ex.getMessage());
        verify(movieRepository, never()).save(any());
    }

    @Test
    void create_rejectsArchivedInitialStatus() {
        assertThrows(BadRequestException.class,
                () -> service.create(request(120, List.of(1), MovieStatus.ARCHIVED), 9L));
        verify(movieRepository, never()).save(any());
    }

    @Test
    void create_rejectsUnknownGenre() {
        when(movieRepository.existsDuplicate(anyString(), any(), isNull())).thenReturn(false);
        when(genreRepository.findAllById(any())).thenReturn(List.of(genre(1, "A")));

        assertThrows(BadRequestException.class,
                () -> service.create(request(120, List.of(1, 2), null), 9L));
        verify(movieRepository, never()).save(any());
    }

    @Test
    void create_publishesEvent() {
        when(movieRepository.existsDuplicate(anyString(), any(), isNull())).thenReturn(false);
        when(genreRepository.findAllById(any())).thenReturn(List.of(genre(1, "A")));
        when(movieRepository.save(any(Movie.class))).thenAnswer(inv -> {
            Movie m = inv.getArgument(0);
            m.setId(42L);
            return m;
        });

        var result = service.create(request(120, List.of(1), null), 9L);

        ArgumentCaptor<Movie> saved = ArgumentCaptor.forClass(Movie.class);
        verify(movieRepository).save(saved.capture());
        assertEquals(9L, saved.getValue().getCreatedBy());
        assertEquals("Phim Mới", saved.getValue().getTitle());
        assertEquals(MovieStatus.COMING_SOON, saved.getValue().getStatus());
        assertEquals(42L, result.id());

        ArgumentCaptor<Object> event = ArgumentCaptor.forClass(Object.class);
        verify(eventPublisher).publishEvent(event.capture());
        MovieChangedEvent changed = (MovieChangedEvent) event.getValue();
        assertEquals(42L, changed.movieId());
        assertEquals(MovieChangedEvent.ChangeType.CREATED, changed.changeType());
    }

    // ---- update ----

    @Test
    void update_durationChangeWithUpcomingNeedsConfirm() {
        when(movieRepository.findById(1L)).thenReturn(Optional.of(existing(1L, MovieStatus.NOW_SHOWING, 100)));
        when(movieRepository.existsDuplicate(anyString(), any(), eq(1L))).thenReturn(false);
        when(genreRepository.findAllById(any())).thenReturn(List.of(genre(1, "A")));
        when(showtimeRepository.countUpcomingByMovieId(eq(1L), any(Instant.class))).thenReturn(2L);

        ConflictException ex = assertThrows(ConflictException.class,
                () -> service.update(1L, request(130, List.of(1), null), false));

        assertTrue(ex.getMessage().contains("2 suất chiếu sắp tới"));
        verify(movieRepository, never()).save(any());
    }

    @Test
    void update_confirmedDurationChangeSaves() {
        Movie movie = existing(1L, MovieStatus.NOW_SHOWING, 100);
        when(movieRepository.findById(1L)).thenReturn(Optional.of(movie));
        when(movieRepository.existsDuplicate(anyString(), any(), eq(1L))).thenReturn(false);
        when(genreRepository.findAllById(any())).thenReturn(List.of(genre(1, "A")));
        when(movieRepository.save(movie)).thenReturn(movie);

        var result = service.update(1L, request(130, List.of(1), null), true);

        assertEquals(130, result.durationMinutes());
        verify(movieRepository).save(movie);
        verify(showtimeRepository, never()).countUpcomingByMovieId(anyLong(), any());
    }

    @Test
    void update_sameDurationDoesNotCheckShowtimes() {
        Movie movie = existing(1L, MovieStatus.NOW_SHOWING, 120);
        when(movieRepository.findById(1L)).thenReturn(Optional.of(movie));
        when(movieRepository.existsDuplicate(anyString(), any(), eq(1L))).thenReturn(false);
        when(genreRepository.findAllById(any())).thenReturn(List.of(genre(1, "A")));
        when(movieRepository.save(movie)).thenReturn(movie);

        service.update(1L, request(120, List.of(1), null), false);

        verify(showtimeRepository, never()).countUpcomingByMovieId(anyLong(), any());
        verify(movieRepository).save(movie);
    }

    // ---- change status ----

    @Test
    void changeStatus_allowsComingSoonToNowShowing() {
        Movie movie = existing(1L, MovieStatus.COMING_SOON, 100);
        when(movieRepository.findAllById(List.of(1L))).thenReturn(List.of(movie));

        var result = service.changeStatus(List.of(1L), MovieStatus.NOW_SHOWING);

        assertEquals(MovieStatus.NOW_SHOWING, movie.getStatus());
        assertEquals(1, result.size());
        verify(movieRepository).saveAll(List.of(movie));
        ArgumentCaptor<Object> event = ArgumentCaptor.forClass(Object.class);
        verify(eventPublisher).publishEvent(event.capture());
        assertEquals(MovieChangedEvent.ChangeType.STATUS_CHANGED, ((MovieChangedEvent) event.getValue()).changeType());
    }

    @Test
    void changeStatus_rejectsNowShowingToComingSoon() {
        Movie ok = existing(1L, MovieStatus.COMING_SOON, 100);
        Movie bad = existing(2L, MovieStatus.NOW_SHOWING, 100);
        when(movieRepository.findAllById(List.of(1L, 2L))).thenReturn(List.of(ok, bad));

        assertThrows(BadRequestException.class,
                () -> service.changeStatus(List.of(1L, 2L), MovieStatus.COMING_SOON));

        assertEquals(MovieStatus.COMING_SOON, ok.getStatus());
        verify(movieRepository, never()).saveAll(anyIterable());
        verify(movieRepository, never()).save(any());
    }

    @Test
    void changeStatus_rejectsArchivedTargetAndArchivedMovies() {
        assertThrows(BadRequestException.class,
                () -> service.changeStatus(List.of(1L), MovieStatus.ARCHIVED));

        Movie archived = existing(2L, MovieStatus.ARCHIVED, 100);
        when(movieRepository.findAllById(List.of(2L))).thenReturn(List.of(archived));
        assertThrows(BadRequestException.class,
                () -> service.changeStatus(List.of(2L), MovieStatus.NOW_SHOWING));

        verify(movieRepository, never()).saveAll(anyIterable());
    }

    @Test
    void changeStatus_missingIdIsNotFound() {
        Movie movie = existing(1L, MovieStatus.COMING_SOON, 100);
        when(movieRepository.findAllById(List.of(1L, 2L))).thenReturn(List.of(movie));

        assertThrows(ResourceNotFoundException.class,
                () -> service.changeStatus(List.of(1L, 2L), MovieStatus.NOW_SHOWING));

        assertEquals(MovieStatus.COMING_SOON, movie.getStatus());
        verify(movieRepository, never()).saveAll(anyIterable());
    }

    // ---- archive ----

    @Test
    void archive_rejectsUpcomingShowtimes() {
        Movie movie = existing(1L, MovieStatus.NOW_SHOWING, 100);
        when(movieRepository.findById(1L)).thenReturn(Optional.of(movie));
        when(showtimeRepository.countUpcomingByMovieId(eq(1L), any(Instant.class))).thenReturn(3L);

        ConflictException ex = assertThrows(ConflictException.class, () -> service.archive(1L));

        assertTrue(ex.getMessage().contains("Không thể lưu trữ"));
        assertTrue(ex.getMessage().contains("3"));
        assertEquals(MovieStatus.NOW_SHOWING, movie.getStatus());
        verify(movieRepository, never()).save(any());
    }

    @Test
    void archive_setsArchivedAndPublishes() {
        Movie movie = existing(1L, MovieStatus.NOW_SHOWING, 100);
        when(movieRepository.findById(1L)).thenReturn(Optional.of(movie));
        when(showtimeRepository.countUpcomingByMovieId(eq(1L), any(Instant.class))).thenReturn(0L);

        service.archive(1L);

        assertEquals(MovieStatus.ARCHIVED, movie.getStatus());
        verify(movieRepository).save(movie);
        ArgumentCaptor<Object> event = ArgumentCaptor.forClass(Object.class);
        verify(eventPublisher).publishEvent(event.capture());
        assertEquals(MovieChangedEvent.ChangeType.ARCHIVED, ((MovieChangedEvent) event.getValue()).changeType());
    }

    // ---- genres ----

    @Test
    void createGenre_rejectsDuplicateIgnoringCase() {
        when(genreRepository.findByNameIgnoreCase("hành động")).thenReturn(Optional.of(genre(1, "Hành Động")));

        assertThrows(ConflictException.class, () -> service.createGenre(" hành động "));
        verify(genreRepository, never()).save(any());
    }

    @Test
    void createGenre_generatesAccentFreeSlug() {
        when(genreRepository.findByNameIgnoreCase("Đời Thường")).thenReturn(Optional.empty());
        when(genreRepository.existsBySlug("doi-thuong")).thenReturn(false);
        when(genreRepository.save(any(Genre.class))).thenAnswer(inv -> {
            Genre g = inv.getArgument(0);
            g.setId(7);
            return g;
        });

        GenreDTO dto = service.createGenre("Đời Thường");

        assertEquals("doi-thuong", dto.slug());
        assertEquals(7, dto.id());
    }

    @Test
    void deleteGenre_rejectsGenreInUse() {
        when(genreRepository.findById(1)).thenReturn(Optional.of(genre(1, "A")));
        when(genreRepository.countMoviesByGenreId(1)).thenReturn(4L);

        ConflictException ex = assertThrows(ConflictException.class, () -> service.deleteGenre(1));

        assertTrue(ex.getMessage().contains("4"));
        verify(genreRepository, never()).delete(any());
    }
}
