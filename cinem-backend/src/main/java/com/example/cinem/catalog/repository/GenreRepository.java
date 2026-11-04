package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.dto.GenreDTO;
import com.example.cinem.catalog.entity.Genre;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface GenreRepository extends JpaRepository<Genre, Integer> {

    Optional<Genre> findByNameIgnoreCase(String name);

    boolean existsBySlug(String slug);

    @Query("select count(m) from Movie m join m.genres g where g.id = :genreId")
    long countMoviesByGenreId(@Param("genreId") Integer genreId);

    @Query("""
            select new com.example.cinem.catalog.dto.GenreDTO(g.id, g.name, g.slug,
                (select count(m) from Movie m join m.genres mg where mg.id = g.id))
            from Genre g
            order by g.name
            """)
    List<GenreDTO> findAllWithMovieCount();
}
