package com.example.cinem.catalog.dto;

import com.example.cinem.catalog.entity.AgeRating;
import com.example.cinem.catalog.entity.MovieStatus;

import java.time.LocalDate;
import java.util.List;

public record MovieDetailDTO(
        Long id,
        String title,
        String synopsis,
        int durationMinutes,
        LocalDate releaseDate,
        String posterUrl,
        String backdropUrl,
        String trailerUrl,
        AgeRating ageRating,
        MovieStatus status,
        List<GenreRefDTO> genres,
        List<String> formats,
        Double averageRating,
        String director,
        String castMembers,
        String language,
        String subtitle
) {
}
