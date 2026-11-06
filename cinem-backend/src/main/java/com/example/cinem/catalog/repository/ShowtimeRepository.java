package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.entity.Showtime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ShowtimeRepository extends JpaRepository<Showtime, Long> {

    @Query("SELECT s FROM Showtime s JOIN FETCH s.movie JOIN FETCH s.room WHERE s.id = :id")
    Optional<Showtime> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT s FROM Showtime s JOIN FETCH s.movie JOIN FETCH s.room WHERE s.movie.id = :movieId ORDER BY s.startTime ASC")
    List<Showtime> findByMovieIdWithDetails(@Param("movieId") Long movieId);

    @Query("""
            select count(s) from Showtime s
            where s.movie.id = :movieId
              and s.status in ('SCHEDULED', 'OPEN_BOOKING')
              and s.startTime > :now
            """)
    long countUpcomingByMovieId(@Param("movieId") Long movieId, @Param("now") Instant now);

    @Query("""
            select s from Showtime s join fetch s.room
            where s.movie.id = :movieId
              and s.status in ('SCHEDULED', 'OPEN_BOOKING')
              and s.startTime >= :from
              and s.startTime < :to
            order by s.startTime asc, s.id asc
            """)
    List<Showtime> findForMovieBetween(@Param("movieId") Long movieId,
                                       @Param("from") Instant from,
                                       @Param("to") Instant to);

    /** Showtimes of a room that have not finished yet. */
    @Query("""
            select count(s) from Showtime s
            where s.room.id = :roomId
              and s.status in ('SCHEDULED', 'OPEN_BOOKING')
              and s.endTime > :now
            """)
    long countUpcomingByRoomId(@Param("roomId") Long roomId, @Param("now") Instant now);

    /** Active showtimes of a room whose end time is after {@code from}, earliest first. */
    @Query("""
            select s from Showtime s
            where s.room.id = :roomId
              and s.status in ('SCHEDULED', 'OPEN_BOOKING')
              and s.endTime > :from
            order by s.startTime asc, s.id asc
            """)
    List<Showtime> findActiveInRoomEndingAfter(@Param("roomId") Long roomId, @Param("from") Instant from);

    /** Every showtime (any status) starting in [from, to), all rooms. */
    @Query("""
            select s from Showtime s join fetch s.room
            where s.startTime >= :from
              and s.startTime < :to
            order by s.startTime asc, s.id asc
            """)
    List<Showtime> findStartingBetween(@Param("from") Instant from, @Param("to") Instant to);

    /** Tickets that still hold a seat for the showtime. */
    @Query(value = """
            select count(*) from tickets t
            where t.showtime_id = :showtimeId
              and t.status in ('ISSUED', 'CHECKED_IN')
            """, nativeQuery = true)
    long countActiveTickets(@Param("showtimeId") Long showtimeId);

    /** Count active booked tickets grouped by showtime IDs. */
    @Query(value = """
            select t.showtime_id, count(*)
            from tickets t
            where t.showtime_id in :showtimeIds
              and t.status in ('ISSUED', 'CHECKED_IN')
            group by t.showtime_id
            """, nativeQuery = true)
    List<Object[]> countActiveTicketsByShowtimeIds(@Param("showtimeIds") List<Long> showtimeIds);
}
