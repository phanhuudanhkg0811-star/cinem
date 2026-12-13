package com.example.cinem.revenue.service;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.dto.ScheduleItemDTO;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class AIShowtimeOptimizerServiceImplIntegrationTest {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final long FIXTURE_MOVIE_ID = 1L;
    private static final long FIXTURE_ROOM_ID = 2L;
    private static final LocalTime FIXTURE_START_TIME = LocalTime.of(10, 0);

    @Autowired
    private AIShowtimeOptimizerService optimizerService;

    @Autowired
    private ShowtimeRepository showtimeRepository;

    private LocalDate fixtureDate;
    private Instant fixtureStart;

    @AfterEach
    void cleanupFixtureShowtimes() {
        if (fixtureDate == null || fixtureStart == null) {
            return;
        }

        Instant from = fixtureDate.atStartOfDay(VIETNAM_ZONE).toInstant();
        Instant to = fixtureDate.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();
        List<Showtime> fixtureShowtimes = showtimeRepository.findStartingBetween(from, to).stream()
                .filter(showtime -> showtime.getRoom().getId().equals(FIXTURE_ROOM_ID))
                .filter(showtime -> showtime.getStartTime().equals(fixtureStart))
                .toList();
        showtimeRepository.deleteAll(fixtureShowtimes);
    }

    @Test
    void apply_successfullyCreatesShowtimeThroughUc14() {
        fixtureDate = LocalDate.now(VIETNAM_ZONE).plusDays(365);
        fixtureStart = fixtureDate.atTime(FIXTURE_START_TIME).atZone(VIETNAM_ZONE).toInstant();
        CreateShowtimeRequest request = new CreateShowtimeRequest(
                FIXTURE_MOVIE_ID,
                FIXTURE_ROOM_ID,
                fixtureDate,
                FIXTURE_START_TIME,
                90000);

        List<ScheduleItemDTO> created = optimizerService.apply(List.of(request));

        assertThat(created).hasSize(1);
        assertThat(created.get(0).movieId()).isEqualTo(FIXTURE_MOVIE_ID);
        assertThat(created.get(0).roomId()).isEqualTo(FIXTURE_ROOM_ID);
        assertThat(created.get(0).status()).isEqualTo("SCHEDULED");
        assertThat(showtimeRepository.findStartingBetween(
                fixtureDate.atStartOfDay(VIETNAM_ZONE).toInstant(),
                fixtureDate.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant()))
                .anyMatch(showtime -> showtime.getRoom().getId().equals(FIXTURE_ROOM_ID)
                        && showtime.getStartTime().equals(fixtureStart));
    }

    @Test
    void apply_returns404WhenMovieDoesNotExist() {
        fixtureDate = LocalDate.now(VIETNAM_ZONE).plusDays(365);
        fixtureStart = fixtureDate.atTime(FIXTURE_START_TIME).atZone(VIETNAM_ZONE).toInstant();
        CreateShowtimeRequest request = new CreateShowtimeRequest(
                999999L,
                FIXTURE_ROOM_ID,
                fixtureDate,
                FIXTURE_START_TIME,
                90000);

        assertThatThrownBy(() -> optimizerService.apply(List.of(request)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("1/1")
                .hasMessageContaining("10:00");
    }

    @Test
    void apply_returns404WhenRoomDoesNotExist() {
        fixtureDate = LocalDate.now(VIETNAM_ZONE).plusDays(365);
        fixtureStart = fixtureDate.atTime(FIXTURE_START_TIME).atZone(VIETNAM_ZONE).toInstant();
        CreateShowtimeRequest request = new CreateShowtimeRequest(
                FIXTURE_MOVIE_ID,
                999999L,
                fixtureDate,
                FIXTURE_START_TIME,
                90000);

        assertThatThrownBy(() -> optimizerService.apply(List.of(request)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("1/1")
                .hasMessageContaining("10:00");
    }

    @Test
    void apply_returns400WhenUc14OpeningRuleIsViolated() {
        fixtureDate = LocalDate.now(VIETNAM_ZONE).plusDays(365);
        fixtureStart = fixtureDate.atTime(7, 0).atZone(VIETNAM_ZONE).toInstant();
        CreateShowtimeRequest request = new CreateShowtimeRequest(
                FIXTURE_MOVIE_ID,
                FIXTURE_ROOM_ID,
                fixtureDate,
                LocalTime.of(7, 0),
                90000);

        assertThatThrownBy(() -> optimizerService.apply(List.of(request)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("1/1")
                .hasMessageContaining("08:00");
    }

    @Test
    void apply_conflictRollsBackTheShowtimeCreatedBeforeFailure() {
        fixtureDate = LocalDate.now(VIETNAM_ZONE).plusDays(365);
        fixtureStart = fixtureDate.atTime(FIXTURE_START_TIME).atZone(VIETNAM_ZONE).toInstant();
        CreateShowtimeRequest request = new CreateShowtimeRequest(
                FIXTURE_MOVIE_ID,
                FIXTURE_ROOM_ID,
                fixtureDate,
                FIXTURE_START_TIME,
                90000);
        CreateShowtimeRequest conflictingMovieRequest = new CreateShowtimeRequest(
                2L,
                FIXTURE_ROOM_ID,
                fixtureDate,
                FIXTURE_START_TIME,
                90000);

        assertThatThrownBy(() -> optimizerService.apply(List.of(request, conflictingMovieRequest)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("Suất 2/2")
                .hasMessageContaining("Phòng 2");

        Instant from = fixtureDate.atStartOfDay(VIETNAM_ZONE).toInstant();
        Instant to = fixtureDate.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();
        assertThat(showtimeRepository.findStartingBetween(from, to))
                .noneMatch(showtime -> showtime.getRoom().getId().equals(FIXTURE_ROOM_ID)
                        && showtime.getStartTime().equals(fixtureStart));
    }
}
