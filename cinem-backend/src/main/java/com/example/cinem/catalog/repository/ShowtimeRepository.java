package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.entity.Showtime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface ShowtimeRepository extends JpaRepository<Showtime, Long> {

    @Query("""
            select count(s) from Showtime s
            where s.movieId = :movieId
              and s.status in ('SCHEDULED', 'OPEN_BOOKING')
              and s.startTime > :now
            """)
    long countUpcomingByMovieId(@Param("movieId") Long movieId, @Param("now") Instant now);

    @Query("""
            select s from Showtime s join fetch s.room
            where s.movieId = :movieId
              and s.status in ('SCHEDULED', 'OPEN_BOOKING')
              and s.startTime >= :from
              and s.startTime < :to
            order by s.startTime asc, s.id asc
            """)
    List<Showtime> findForMovieBetween(@Param("movieId") Long movieId,
                                       @Param("from") Instant from,
                                       @Param("to") Instant to);
}
