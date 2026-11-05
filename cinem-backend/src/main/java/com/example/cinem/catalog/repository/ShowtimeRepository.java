package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.entity.Showtime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ShowtimeRepository extends JpaRepository<Showtime, Long> {

    @Query("SELECT s FROM Showtime s JOIN FETCH s.movie JOIN FETCH s.room WHERE s.id = :id")
    Optional<Showtime> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT s FROM Showtime s JOIN FETCH s.movie JOIN FETCH s.room WHERE s.movie.id = :movieId ORDER BY s.startTime ASC")
    List<Showtime> findByMovieIdWithDetails(@Param("movieId") Long movieId);
}
