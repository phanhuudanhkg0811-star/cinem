package com.example.cinem.engagement.service;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.engagement.dto.CreateReviewRequest;
import com.example.cinem.engagement.dto.ReviewResponseDTO;
import com.example.cinem.engagement.entity.MovieReview;
import com.example.cinem.engagement.repository.MovieReviewRepository;
import com.example.cinem.engagement.service.impl.MovieReviewServiceImpl;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MovieReviewServiceTest {

    @Mock
    private MovieReviewRepository movieReviewRepository;

    @Mock
    private MovieRepository movieRepository;

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ReviewAiSummaryService reviewAiSummaryService;

    private ProfanityFilterService profanityFilterService;
    private MovieReviewServiceImpl movieReviewService;

    private Movie mockMovie;
    private User mockUser;

    @BeforeEach
    void setUp() {
        profanityFilterService = new ProfanityFilterService();
        movieReviewService = new MovieReviewServiceImpl(
                movieReviewRepository,
                movieRepository,
                ticketRepository,
                userRepository,
                profanityFilterService,
                reviewAiSummaryService
        );

        mockMovie = Movie.builder()
                .id(1L)
                .title("Dune: Hành Tinh Cát - Phần Hai")
                .ratingAverage(0.0)
                .reviewCount(0)
                .build();

        mockUser = User.builder()
                .id(4L)
                .fullName("Phan Hữu Danh")
                .email("customer@cinem.vn")
                .build();
    }

    @Test
    @DisplayName("Should throw ForbiddenException when user has no checked-in ticket for this movie")
    void testGatingNoCheckedInTicket() {
        when(movieRepository.findById(1L)).thenReturn(Optional.of(mockMovie));
        when(userRepository.findById(4L)).thenReturn(Optional.of(mockUser));
        when(ticketRepository.hasCheckedInTicketForMovie(4L, 1L)).thenReturn(false);

        CreateReviewRequest request = new CreateReviewRequest(5, "Phim rất hay, âm thanh đỉnh cao!");

        assertThatThrownBy(() -> movieReviewService.submitReview(1L, 4L, request))
                .isInstanceOf(ForbiddenException.class)
                .hasMessageContaining("CHECKED_IN");

        verify(movieReviewRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw BadRequestException when review contains profanity")
    void testProfanityRejection() {
        when(movieRepository.findById(1L)).thenReturn(Optional.of(mockMovie));
        when(userRepository.findById(4L)).thenReturn(Optional.of(mockUser));
        when(ticketRepository.hasCheckedInTicketForMovie(4L, 1L)).thenReturn(true);

        CreateReviewRequest badRequest = new CreateReviewRequest(1, "Phim xem chán như vcl phí tiền");

        assertThatThrownBy(() -> movieReviewService.submitReview(1L, 4L, badRequest))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("chuẩn mực cộng đồng");

        verify(movieReviewRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should create review with verified buyer badge and update movie rating")
    void testSuccessfulVerifiedReview() {
        when(movieRepository.findById(1L)).thenReturn(Optional.of(mockMovie));
        when(userRepository.findById(4L)).thenReturn(Optional.of(mockUser));
        when(ticketRepository.hasCheckedInTicketForMovie(4L, 1L)).thenReturn(true);
        when(movieReviewRepository.findByMovieIdAndUserId(1L, 4L)).thenReturn(Optional.empty());

        MovieReview savedReview = MovieReview.builder()
                .id(10L)
                .movie(mockMovie)
                .user(mockUser)
                .ratingStars(5)
                .reviewText("Phim siêu đỉnh, hình ảnh IMAX sống động!")
                .isVerifiedBuyer(true)
                .build();

        when(movieReviewRepository.save(any(MovieReview.class))).thenReturn(savedReview);
        when(movieReviewRepository.calculateAverageAndCount(1L)).thenReturn(new Object[]{5.0, 1});

        CreateReviewRequest request = new CreateReviewRequest(5, "Phim siêu đỉnh, hình ảnh IMAX sống động!");

        ReviewResponseDTO response = movieReviewService.submitReview(1L, 4L, request);

        assertThat(response).isNotNull();
        assertThat(response.ratingStars()).isEqualTo(5);
        assertThat(response.isVerifiedBuyer()).isTrue();
        assertThat(response.userName()).isEqualTo("Phan Hữu Danh");

        // Verify movie stats updated and Redis L1 AI summary cache evicted (Plan 07)
        verify(movieRepository).save(mockMovie);
        verify(reviewAiSummaryService).evictCache(1L);
        assertThat(mockMovie.getRatingAverage()).isEqualTo(5.0);
        assertThat(mockMovie.getReviewCount()).isEqualTo(1);
    }

    private MovieReview existingReview(Long id, User author, int stars) {
        return MovieReview.builder()
                .id(id)
                .movie(mockMovie)
                .user(author)
                .ratingStars(stars)
                .reviewText("Phim hay, đáng xem lại lần nữa.")
                .isVerifiedBuyer(true)
                .build();
    }

    @Test
    @DisplayName("Should recompute rating stats from a wrapped native query row after an edit")
    void testUpdateRecomputesStatsFromWrappedRow() {
        mockMovie.setRatingAverage(5.0);
        mockMovie.setReviewCount(2);
        MovieReview review = existingReview(10L, mockUser, 5);
        when(movieRepository.findById(1L)).thenReturn(Optional.of(mockMovie));
        when(userRepository.findById(4L)).thenReturn(Optional.of(mockUser));
        when(ticketRepository.hasCheckedInTicketForMovie(4L, 1L)).thenReturn(true);
        when(movieReviewRepository.findByMovieIdAndUserId(1L, 4L)).thenReturn(Optional.of(review));
        when(movieReviewRepository.save(review)).thenReturn(review);
        // Hibernate may wrap the single aggregate row of a native query.
        when(movieReviewRepository.calculateAverageAndCount(1L))
                .thenReturn(new Object[]{new Object[]{3.5, 2L}});

        movieReviewService.submitReview(1L, 4L, new CreateReviewRequest(2, "Xem lại thấy không hay bằng lần đầu."));

        assertThat(review.getRatingStars()).isEqualTo(2);
        assertThat(mockMovie.getRatingAverage()).isEqualTo(3.5);
        assertThat(mockMovie.getReviewCount()).isEqualTo(2);
    }

    @Test
    @DisplayName("Author deletes own review: stats recomputed after flush and AI cache evicted")
    void testDeleteOwnReviewRecomputesStats() {
        mockMovie.setRatingAverage(4.5);
        mockMovie.setReviewCount(2);
        MovieReview review = existingReview(10L, mockUser, 5);
        when(movieReviewRepository.findById(10L)).thenReturn(Optional.of(review));
        when(movieReviewRepository.calculateAverageAndCount(1L)).thenReturn(new Object[]{4.0, 1L});

        movieReviewService.deleteReview(1L, 10L, 4L, false);

        var inOrder = inOrder(movieReviewRepository);
        inOrder.verify(movieReviewRepository).delete(review);
        inOrder.verify(movieReviewRepository).flush();
        inOrder.verify(movieReviewRepository).calculateAverageAndCount(1L);
        verify(movieRepository).save(mockMovie);
        verify(reviewAiSummaryService).evictCache(1L);
        assertThat(mockMovie.getRatingAverage()).isEqualTo(4.0);
        assertThat(mockMovie.getReviewCount()).isEqualTo(1);
    }

    @Test
    @DisplayName("Deleting the last review resets stats to zero")
    void testDeleteLastReviewResetsStats() {
        mockMovie.setRatingAverage(5.0);
        mockMovie.setReviewCount(1);
        when(movieReviewRepository.findById(10L)).thenReturn(Optional.of(existingReview(10L, mockUser, 5)));
        when(movieReviewRepository.calculateAverageAndCount(1L)).thenReturn(new Object[]{0.0, 0L});

        movieReviewService.deleteReview(1L, 10L, 4L, false);

        assertThat(mockMovie.getRatingAverage()).isEqualTo(0.0);
        assertThat(mockMovie.getReviewCount()).isZero();
    }

    @Test
    @DisplayName("Should forbid deleting another user's review")
    void testDeleteOthersReviewForbidden() {
        User other = User.builder().id(99L).fullName("Người khác").build();
        when(movieReviewRepository.findById(10L)).thenReturn(Optional.of(existingReview(10L, other, 1)));

        assertThatThrownBy(() -> movieReviewService.deleteReview(1L, 10L, 4L, false))
                .isInstanceOf(ForbiddenException.class);

        verify(movieReviewRepository, never()).delete(any());
        verify(movieRepository, never()).save(any());
    }

    @Test
    @DisplayName("Admin can delete any review")
    void testAdminDeletesAnyReview() {
        User other = User.builder().id(99L).fullName("Người khác").build();
        MovieReview review = existingReview(10L, other, 1);
        when(movieReviewRepository.findById(10L)).thenReturn(Optional.of(review));
        when(movieReviewRepository.calculateAverageAndCount(1L)).thenReturn(new Object[]{0.0, 0L});

        movieReviewService.deleteReview(1L, 10L, 1L, true);

        verify(movieReviewRepository).delete(review);
    }

    @Test
    @DisplayName("Should return 404 when the review belongs to another movie")
    void testDeleteReviewOfOtherMovieNotFound() {
        when(movieReviewRepository.findById(10L)).thenReturn(Optional.of(existingReview(10L, mockUser, 5)));

        assertThatThrownBy(() -> movieReviewService.deleteReview(2L, 10L, 4L, false))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(movieReviewRepository, never()).delete(any());
    }
}
