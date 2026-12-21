package com.example.cinem.engagement.service;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.repository.MovieRepository;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.engagement.dto.CreateReviewRequest;
import com.example.cinem.engagement.dto.ReviewResponseDTO;
import com.example.cinem.engagement.entity.MovieReview;
import com.example.cinem.engagement.event.MovieReviewChangedEvent;
import com.example.cinem.engagement.repository.MovieReviewRepository;
import com.example.cinem.engagement.repository.ReviewAiSummaryRepository;
import com.example.cinem.engagement.service.impl.MovieReviewServiceImpl;
import com.example.cinem.engagement.service.impl.ReviewAiSummaryServiceImpl;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.redis.core.StringRedisTemplate;
import tools.jackson.databind.ObjectMapper;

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
    @Mock
    private ApplicationEventPublisher eventPublisher;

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
                reviewAiSummaryService,
                eventPublisher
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
    void editingReviewInvalidatesBothSummaryCachesEvenWhenCountStaysTheSame() {
        var summaries = mock(ReviewAiSummaryRepository.class);
        var redis = mock(StringRedisTemplate.class);
        var summaryService = new ReviewAiSummaryServiceImpl(
                movieReviewRepository, summaries, new ObjectMapper(), redis, "", "", 30L);
        var reviews = new MovieReviewServiceImpl(movieReviewRepository, movieRepository,
                ticketRepository, userRepository, profanityFilterService, summaryService, eventPublisher);
        mockMovie.setReviewCount(1);
        var existing = MovieReview.builder().id(10L).movie(mockMovie).user(mockUser)
                .ratingStars(5).reviewText("Nhận xét cũ").build();
        when(movieRepository.findById(1L)).thenReturn(Optional.of(mockMovie));
        when(userRepository.findById(4L)).thenReturn(Optional.of(mockUser));
        when(ticketRepository.hasCheckedInTicketForMovie(4L, 1L)).thenReturn(true);
        when(movieReviewRepository.findByMovieIdAndUserId(1L, 4L)).thenReturn(Optional.of(existing));
        when(movieReviewRepository.save(existing)).thenReturn(existing);
        when(movieReviewRepository.calculateAverageAndCount(1L)).thenReturn(new Object[]{5.0, 1});

        reviews.submitReview(1L, 4L, new CreateReviewRequest(5, "Nhận xét mới về phần âm thanh."));

        assertThat(existing.getReviewText()).isEqualTo("Nhận xét mới về phần âm thanh.");
        assertThat(mockMovie.getReviewCount()).isEqualTo(1);
        verify(summaries).deleteByMovieId(1L);
        verify(redis).delete("cinem:ai:review-summary:1");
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
        // CinemBot re-indexes reviews after the commit (RagIndexRefreshListener).
        verify(eventPublisher).publishEvent(new MovieReviewChangedEvent(1L));
        assertThat(mockMovie.getRatingAverage()).isEqualTo(5.0);
        assertThat(mockMovie.getReviewCount()).isEqualTo(1);
    }
}

