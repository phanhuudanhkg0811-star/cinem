package com.example.cinem.catalog.service.impl;

import com.example.cinem.catalog.dto.GenreDTO;
import com.example.cinem.catalog.dto.GenreRefDTO;
import com.example.cinem.catalog.dto.MovieDetailDTO;
import com.example.cinem.catalog.dto.MovieRequest;
import com.example.cinem.catalog.dto.MovieSummaryDTO;
import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.dto.ShowtimeDTO;
import com.example.cinem.catalog.entity.Genre;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.MovieStatus;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.event.MovieChangedEvent;
import com.example.cinem.catalog.event.MovieChangedEvent.ChangeType;
import com.example.cinem.catalog.repository.GenreRepository;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.catalog.service.MovieCatalogService;
import com.example.cinem.catalog.service.MovieSearchText;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class MovieCatalogServiceImpl implements MovieCatalogService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int DEFAULT_MAX_LIMIT = 50;
    private static final List<String> FORMAT_ORDER = List.of("2D", "3D", "IMAX");

    private final MovieRepository movieRepository;
    private final GenreRepository genreRepository;
    private final ShowtimeRepository showtimeRepository;
    private final ApplicationEventPublisher eventPublisher;

    /** Not constructor-injected; tests replace it to control "now". */
    private Clock clock = Clock.systemUTC();

    // ------------------------------------------------------------------
    // Public read
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public PageResponse<MovieSummaryDTO> search(MovieStatus status, String query, Integer genreId,
                                                String format, int page, int limit) {
        if (status == MovieStatus.ARCHIVED) {
            throw new BadRequestException("Không thể tìm phim đã lưu trữ.");
        }
        Page<Long> idPage = searchIds(false, status, query, genreId, format, page, limit);
        List<Movie> movies = loadInOrder(idPage.getContent());
        Map<Long, Double> ratings = loadRatings(idPage.getContent());
        List<MovieSummaryDTO> items = movies.stream()
                .map(m -> toSummary(m, ratings.get(m.getId())))
                .toList();
        return PageResponse.of(items, idPage);
    }

    @Override
    @Transactional(readOnly = true)
    public MovieDetailDTO getById(Long id) {
        Movie movie = movieRepository.findById(id)
                .filter(m -> m.getStatus() != MovieStatus.ARCHIVED)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim."));
        return toDetail(movie, loadRatings(List.of(id)).get(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<MovieSummaryDTO> recommended(int limit) {
        int size = clamp(limit, 1, DEFAULT_MAX_LIMIT);
        List<Long> ids = movieRepository.findRecommendedIds(size);
        if (ids.isEmpty()) {
            return List.of();
        }
        List<Movie> movies = loadInOrder(ids);
        Map<Long, Double> ratings = loadRatings(ids);
        return movies.stream().map(m -> toSummary(m, ratings.get(m.getId()))).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<GenreDTO> listGenres() {
        return genreRepository.findAllWithMovieCount();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ShowtimeDTO> showtimes(Long movieId, LocalDate date) {
        Instant dayStart = date.atStartOfDay(VIETNAM_ZONE).toInstant();
        Instant dayEnd = date.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();
        Instant now = Instant.now(clock);
        Instant from = now.isAfter(dayStart) ? now : dayStart;
        if (!from.isBefore(dayEnd)) {
            return List.of();
        }
        List<Showtime> showtimes = showtimeRepository.findForMovieBetween(movieId, from, dayEnd);
        if (showtimes.isEmpty()) {
            return List.of();
        }

        List<Long> showtimeIds = showtimes.stream().map(Showtime::getId).toList();
        Map<Long, Integer> bookedCounts = new HashMap<>();
        try {
            List<Object[]> rows = showtimeRepository.countActiveTicketsByShowtimeIds(showtimeIds);
            for (Object[] r : rows) {
                if (r[0] != null && r[1] != null) {
                    Long stId = ((Number) r[0]).longValue();
                    int count = ((Number) r[1]).intValue();
                    bookedCounts.put(stId, count);
                }
            }
        } catch (Exception ex) {
            log.warn("Failed to query booked ticket counts for showtimes: {}", ex.getMessage());
        }

        return showtimes.stream()
                .map(s -> toShowtime(s, bookedCounts.getOrDefault(s.getId(), 0)))
                .toList();
    }

    // ------------------------------------------------------------------
    // Management
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public PageResponse<MovieDetailDTO> manageSearch(MovieStatus status, String query, Integer genreId,
                                                     String format, int page, int limit) {
        Page<Long> idPage = searchIds(true, status, query, genreId, format, page, limit);
        List<Movie> movies = loadInOrder(idPage.getContent());
        Map<Long, Double> ratings = loadRatings(idPage.getContent());
        List<MovieDetailDTO> items = movies.stream()
                .map(m -> toDetail(m, ratings.get(m.getId())))
                .toList();
        return PageResponse.of(items, idPage);
    }

    @Override
    @Transactional
    public MovieDetailDTO create(MovieRequest request, Long actorId) {
        MovieStatus status = request.status() == null ? MovieStatus.COMING_SOON : request.status();
        if (status == MovieStatus.ARCHIVED) {
            throw new BadRequestException("Không thể tạo phim với trạng thái đã lưu trữ.");
        }
        String title = request.title().trim();
        if (movieRepository.existsDuplicate(title, request.releaseDate(), null)) {
            throw new ConflictException("Phim này đã tồn tại trong danh mục.");
        }
        Set<Genre> genres = resolveGenres(request.genreIds());

        Movie movie = Movie.builder()
                .status(status)
                .createdBy(actorId)
                .build();
        applyRequest(movie, request, title, genres);

        Movie saved = movieRepository.save(movie);
        eventPublisher.publishEvent(new MovieChangedEvent(saved.getId(), ChangeType.CREATED));
        return toDetail(saved, null);
    }

    @Override
    @Transactional
    public MovieDetailDTO update(Long id, MovieRequest request, boolean confirmDurationChange) {
        Movie movie = movieRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim."));
        if (movie.getStatus() == MovieStatus.ARCHIVED) {
            throw new BadRequestException("Phim đã được lưu trữ, không thể chỉnh sửa.");
        }
        String title = request.title().trim();
        if (movieRepository.existsDuplicate(title, request.releaseDate(), id)) {
            throw new ConflictException("Phim này đã tồn tại trong danh mục.");
        }
        Set<Genre> genres = resolveGenres(request.genreIds());

        if (request.durationMinutes() != movie.getDurationMinutes() && !confirmDurationChange) {
            long upcoming = showtimeRepository.countUpcomingByMovieId(id, Instant.now(clock));
            if (upcoming > 0) {
                throw new ConflictException("Phim đang có " + upcoming + " suất chiếu sắp tới. "
                        + "Thay đổi thời lượng có thể gây xung đột lịch chiếu, vui lòng xác nhận để tiếp tục.");
            }
        }

        applyRequest(movie, request, title, genres);
        Movie saved = movieRepository.save(movie);
        eventPublisher.publishEvent(new MovieChangedEvent(saved.getId(), ChangeType.UPDATED));
        return toDetail(saved, loadRatings(List.of(id)).get(id));
    }

    @Override
    @Transactional
    public List<MovieDetailDTO> changeStatus(List<Long> ids, MovieStatus status) {
        if (ids == null || ids.isEmpty()) {
            throw new BadRequestException("Phải chọn ít nhất một phim.");
        }
        if (status == null || status == MovieStatus.ARCHIVED) {
            throw new BadRequestException("Trạng thái không hợp lệ. Hãy dùng chức năng lưu trữ để lưu trữ phim.");
        }
        List<Long> distinctIds = new ArrayList<>(new LinkedHashSet<>(ids));
        Map<Long, Movie> byId = new HashMap<>();
        for (Movie movie : movieRepository.findAllById(distinctIds)) {
            byId.put(movie.getId(), movie);
        }
        List<Movie> movies = new ArrayList<>();
        for (Long id : distinctIds) {
            Movie movie = byId.get(id);
            if (movie == null) {
                throw new ResourceNotFoundException("Không tìm thấy phim có mã " + id + ".");
            }
            movies.add(movie);
        }
        // Validate everything first so the change is all or nothing.
        for (Movie movie : movies) {
            if (movie.getStatus() == MovieStatus.ARCHIVED) {
                throw new BadRequestException("Phim '" + movie.getTitle() + "' đã được lưu trữ, không thể đổi trạng thái.");
            }
            if (movie.getStatus() == MovieStatus.NOW_SHOWING && status == MovieStatus.COMING_SOON) {
                throw new BadRequestException("Phim '" + movie.getTitle()
                        + "' đang chiếu, không thể chuyển về sắp chiếu.");
            }
        }
        List<Movie> changed = movies.stream().filter(m -> m.getStatus() != status).toList();
        changed.forEach(m -> m.setStatus(status));
        if (!changed.isEmpty()) {
            movieRepository.saveAll(changed);
            changed.forEach(m -> eventPublisher.publishEvent(
                    new MovieChangedEvent(m.getId(), ChangeType.STATUS_CHANGED)));
        }
        Map<Long, Double> ratings = loadRatings(distinctIds);
        return movies.stream().map(m -> toDetail(m, ratings.get(m.getId()))).toList();
    }

    @Override
    @Transactional
    public void archive(Long id) {
        Movie movie = movieRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phim."));
        if (movie.getStatus() == MovieStatus.ARCHIVED) {
            return;
        }
        long upcoming = showtimeRepository.countUpcomingByMovieId(id, Instant.now(clock));
        if (upcoming > 0) {
            throw new ConflictException("Không thể lưu trữ phim còn " + upcoming
                    + " suất chiếu sắp tới. Hãy hủy các suất chiếu trước.");
        }
        movie.setStatus(MovieStatus.ARCHIVED);
        movieRepository.save(movie);
        eventPublisher.publishEvent(new MovieChangedEvent(id, ChangeType.ARCHIVED));
    }

    @Override
    @Transactional
    public GenreDTO createGenre(String name) {
        String clean = cleanGenreName(name);
        if (genreRepository.findByNameIgnoreCase(clean).isPresent()) {
            throw new ConflictException("Thể loại '" + clean + "' đã tồn tại.");
        }
        String slug = slugify(clean);
        if (genreRepository.existsBySlug(slug)) {
            throw new ConflictException("Thể loại '" + clean + "' đã tồn tại.");
        }
        Genre saved = genreRepository.save(Genre.builder().name(clean).slug(slug).build());
        return new GenreDTO(saved.getId(), saved.getName(), saved.getSlug(), 0);
    }

    @Override
    @Transactional
    public GenreDTO renameGenre(Integer id, String name) {
        Genre genre = genreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thể loại."));
        String clean = cleanGenreName(name);
        genreRepository.findByNameIgnoreCase(clean)
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new ConflictException("Thể loại '" + clean + "' đã tồn tại.");
                });
        String slug = slugify(clean);
        if (!slug.equals(genre.getSlug()) && genreRepository.existsBySlug(slug)) {
            throw new ConflictException("Thể loại '" + clean + "' đã tồn tại.");
        }
        genre.setName(clean);
        genre.setSlug(slug);
        Genre saved = genreRepository.save(genre);
        return new GenreDTO(saved.getId(), saved.getName(), saved.getSlug(),
                genreRepository.countMoviesByGenreId(id));
    }

    @Override
    @Transactional
    public void deleteGenre(Integer id) {
        Genre genre = genreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thể loại."));
        long count = genreRepository.countMoviesByGenreId(id);
        if (count > 0) {
            throw new ConflictException("Không thể xóa thể loại đang được dùng bởi " + count + " phim.");
        }
        genreRepository.delete(genre);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private Page<Long> searchIds(boolean includeArchived, MovieStatus status, String query, Integer genreId,
                                 String format, int page, int limit) {
        String normalizedFormat = MovieSearchText.normalize(format);
        if (normalizedFormat != null && !FORMAT_ORDER.contains(normalizedFormat)) {
            throw new BadRequestException("Định dạng phải là 2D, 3D hoặc IMAX.");
        }
        String normalizedQuery = MovieSearchText.normalize(query);
        String likeQuery = MovieSearchText.escapeLike(normalizedQuery);
        int pageIndex = Math.max(page, 1) - 1;
        int size = clamp(limit, 1, DEFAULT_MAX_LIMIT);
        return movieRepository.searchIds(
                includeArchived,
                status == null ? null : status.name(),
                genreId,
                normalizedFormat,
                normalizedQuery,
                likeQuery,
                PageRequest.of(pageIndex, size));
    }

    private List<Movie> loadInOrder(List<Long> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<Long, Movie> byId = new HashMap<>();
        for (Movie movie : movieRepository.findAllWithDetailsByIdIn(ids)) {
            byId.put(movie.getId(), movie);
        }
        List<Movie> ordered = new ArrayList<>();
        for (Long id : ids) {
            Movie movie = byId.get(id);
            if (movie != null) {
                ordered.add(movie);
            }
        }
        return ordered;
    }

    private Map<Long, Double> loadRatings(List<Long> ids) {
        Map<Long, Double> ratings = new HashMap<>();
        if (ids.isEmpty()) {
            return ratings;
        }
        for (Object[] row : movieRepository.averageRatings(ids)) {
            if (row[0] instanceof Number movieId && row[1] instanceof Number avg) {
                ratings.put(movieId.longValue(), Math.round(avg.doubleValue() * 10.0) / 10.0);
            }
        }
        return ratings;
    }

    private Set<Genre> resolveGenres(List<Integer> genreIds) {
        Set<Integer> distinct = new LinkedHashSet<>(genreIds);
        List<Genre> found = genreRepository.findAllById(distinct);
        if (found.size() != distinct.size()) {
            throw new BadRequestException("Có thể loại không tồn tại.");
        }
        return new HashSet<>(found);
    }

    private void applyRequest(Movie movie, MovieRequest request, String title, Set<Genre> genres) {
        movie.setTitle(title);
        movie.setSynopsis(request.synopsis());
        movie.setDurationMinutes(request.durationMinutes());
        movie.setReleaseDate(request.releaseDate());
        movie.setAgeRating(request.ageRating().name());
        movie.setLanguage(request.language());
        movie.setSubtitle(request.subtitle());
        movie.setDirector(request.director());
        movie.setCastMembers(request.castMembers());
        movie.setPosterUrl(request.posterUrl());
        movie.setBackdropUrl(request.backdropUrl());
        movie.setTrailerUrl(request.trailerUrl());
        movie.setGenres(genres);
        movie.setFormats(new HashSet<>(request.formats()));
    }

    private static String cleanGenreName(String name) {
        String clean = MovieSearchText.normalize(name);
        if (clean == null) {
            throw new BadRequestException("Tên thể loại không được để trống.");
        }
        if (clean.length() > 50) {
            throw new BadRequestException("Tên thể loại tối đa 50 ký tự.");
        }
        return clean;
    }

    static String slugify(String name) {
        String ascii = Normalizer.normalize(name.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        String slug = ascii.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (slug.isEmpty()) {
            throw new BadRequestException("Tên thể loại không hợp lệ.");
        }
        return slug.length() > 60 ? slug.substring(0, 60).replaceAll("-+$", "") : slug;
    }

    private static int clamp(int value, int min, int max) {
        return Math.max(min, Math.min(max, value));
    }

    private static List<String> sortedFormats(Set<String> formats) {
        return formats.stream()
                .sorted(Comparator.comparingInt((String f) -> {
                    int idx = FORMAT_ORDER.indexOf(f);
                    return idx < 0 ? Integer.MAX_VALUE : idx;
                }))
                .toList();
    }

    private static List<GenreRefDTO> sortedGenres(Set<Genre> genres) {
        return genres.stream()
                .sorted(Comparator.comparing(Genre::getName, String.CASE_INSENSITIVE_ORDER))
                .map(g -> new GenreRefDTO(g.getId(), g.getName()))
                .toList();
    }

    private MovieSummaryDTO toSummary(Movie m, Double averageRating) {
        return new MovieSummaryDTO(
                m.getId(), m.getTitle(), m.getSynopsis(), m.getDurationMinutes(), m.getReleaseDate(),
                m.getPosterUrl(), m.getBackdropUrl(), m.getTrailerUrl(), m.getAgeRating(), m.getStatus(),
                sortedGenres(m.getGenres()), sortedFormats(m.getFormats()), averageRating);
    }

    private MovieDetailDTO toDetail(Movie m, Double averageRating) {
        return new MovieDetailDTO(
                m.getId(), m.getTitle(), m.getSynopsis(), m.getDurationMinutes(), m.getReleaseDate(),
                m.getPosterUrl(), m.getBackdropUrl(), m.getTrailerUrl(), m.getAgeRating(), m.getStatus(),
                sortedGenres(m.getGenres()), sortedFormats(m.getFormats()), averageRating,
                m.getDirector(), m.getCastMembers(), m.getLanguage(), m.getSubtitle());
    }

    private ShowtimeDTO toShowtime(Showtime s) {
        return toShowtime(s, 0);
    }

    private ShowtimeDTO toShowtime(Showtime s, int bookedCount) {
        int totalSeats = (s.getRoom() != null && s.getRoom().getTotalSeats() != null)
                ? s.getRoom().getTotalSeats() : 40;
        int availableSeats = Math.max(0, totalSeats - bookedCount);
        return new ShowtimeDTO(
                s.getId(), s.getMovie().getId(), s.getRoom().getId(), s.getRoom().getName(),
                formatOf(s.getRoom().getRoomType()), s.getStartTime(), s.getEndTime(),
                s.getBasePrice(), s.getStatus(), totalSeats, availableSeats);
    }

    private static String formatOf(String roomType) {
        return switch (roomType) {
            case "ROOM_3D" -> "3D";
            case "ROOM_IMAX" -> "IMAX";
            default -> "2D";
        };
    }
}
