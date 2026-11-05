package com.example.cinem.catalog.service;

import com.example.cinem.catalog.dto.MovieSummaryDTO;
import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.entity.Genre;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.MovieStatus;
import com.example.cinem.catalog.repository.GenreRepository;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.impl.MovieCatalogServiceImpl;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MovieCatalogServiceTest {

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
        Clock fixed = Clock.fixed(Instant.parse("2026-11-01T00:00:00Z"), ZoneOffset.UTC);
        ReflectionTestUtils.setField(service, "clock", fixed);
    }

    private static Movie movie(long id, String title, MovieStatus status) {
        return Movie.builder()
                .id(id)
                .title(title)
                .durationMinutes(120)
                .releaseDate(LocalDate.of(2026, 10, 1))
                .status(status)
                .genres(Set.of(Genre.builder().id(1).name("Hành Động").slug("hanh-dong").build()))
                .formats(Set.of("IMAX", "2D"))
                .build();
    }

    @Test
    void search_rejectsArchivedStatus() {
        assertThrows(BadRequestException.class,
                () -> service.search(MovieStatus.ARCHIVED, null, null, null, 1, 12));
    }

    @Test
    void search_rejectsUnknownFormat() {
        assertThrows(BadRequestException.class,
                () -> service.search(null, null, null, "4DX", 1, 12));
    }

    @Test
    void search_blankQueryIsTreatedAsNoQuery() {
        when(movieRepository.searchIds(eq(false), isNull(), isNull(), isNull(), isNull(), isNull(),
                any(Pageable.class))).thenReturn(Page.empty());

        PageResponse<MovieSummaryDTO> result = service.search(null, "   ", null, null, 1, 12);

        assertEquals(0, result.items().size());
        verify(movieRepository).searchIds(eq(false), isNull(), isNull(), isNull(), isNull(), isNull(),
                any(Pageable.class));
    }

    @Test
    void search_escapesLikeWildcards() {
        when(movieRepository.searchIds(eq(false), isNull(), isNull(), isNull(), eq("100%"), eq("100\\%"),
                any(Pageable.class))).thenReturn(Page.empty());

        service.search(null, " 100% ", null, null, 1, 12);

        verify(movieRepository).searchIds(eq(false), isNull(), isNull(), isNull(), eq("100%"), eq("100\\%"),
                any(Pageable.class));
    }

    @Test
    void search_clampsPageAndLimit() {
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        when(movieRepository.searchIds(eq(false), isNull(), isNull(), isNull(), isNull(), isNull(),
                captor.capture())).thenReturn(Page.empty());

        service.search(null, null, null, null, 0, 1000);

        assertEquals(0, captor.getValue().getPageNumber());
        assertEquals(50, captor.getValue().getPageSize());
    }

    @Test
    void search_keepsRepositoryOrder() {
        List<Long> ids = List.of(3L, 1L, 2L);
        when(movieRepository.searchIds(eq(false), isNull(), isNull(), isNull(), isNull(), isNull(),
                any(Pageable.class))).thenReturn(new PageImpl<>(ids));
        when(movieRepository.findAllWithDetailsByIdIn(ids)).thenReturn(List.of(
                movie(1L, "A", MovieStatus.NOW_SHOWING),
                movie(2L, "B", MovieStatus.NOW_SHOWING),
                movie(3L, "C", MovieStatus.NOW_SHOWING)));
        when(movieRepository.averageRatings(ids)).thenReturn(Collections.singletonList(
                new Object[]{1L, 4.26}));

        PageResponse<MovieSummaryDTO> result = service.search(null, null, null, null, 1, 12);

        assertEquals(List.of(3L, 1L, 2L), result.items().stream().map(MovieSummaryDTO::id).toList());
        assertEquals(4.3, result.items().get(1).averageRating());
        assertEquals(List.of("2D", "IMAX"), result.items().get(0).formats());
        assertEquals(1, result.page());
    }

    @Test
    void getById_archivedMovieIsNotFound() {
        when(movieRepository.findById(5L)).thenReturn(Optional.of(movie(5L, "Old", MovieStatus.ARCHIVED)));

        assertThrows(ResourceNotFoundException.class, () -> service.getById(5L));
    }

    @Test
    void getById_missingMovieIsNotFound() {
        when(movieRepository.findById(9L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.getById(9L));
    }

    @Test
    void showtimes_usesVietnamDayBoundaries() {
        when(showtimeRepository.findForMovieBetween(eq(7L), any(Instant.class), any(Instant.class)))
                .thenReturn(List.of());

        service.showtimes(7L, LocalDate.of(2026, 11, 5));

        verify(showtimeRepository).findForMovieBetween(7L,
                Instant.parse("2026-11-04T17:00:00Z"),
                Instant.parse("2026-11-05T17:00:00Z"));
    }

    @Test
    void showtimes_lowerBoundIsNowWhenDayAlreadyStarted() {
        Clock fixed = Clock.fixed(Instant.parse("2026-11-05T03:00:00Z"), ZoneOffset.UTC);
        ReflectionTestUtils.setField(service, "clock", fixed);
        when(showtimeRepository.findForMovieBetween(eq(7L), any(Instant.class), any(Instant.class)))
                .thenReturn(List.of());

        service.showtimes(7L, LocalDate.of(2026, 11, 5));

        verify(showtimeRepository).findForMovieBetween(7L,
                Instant.parse("2026-11-05T03:00:00Z"),
                Instant.parse("2026-11-05T17:00:00Z"));
    }

    @Test
    void showtimes_pastDayIsEmptyWithoutQuery() {
        Clock fixed = Clock.fixed(Instant.parse("2026-11-10T00:00:00Z"), ZoneOffset.UTC);
        ReflectionTestUtils.setField(service, "clock", fixed);

        assertEquals(0, service.showtimes(7L, LocalDate.of(2026, 11, 5)).size());
    }
}
