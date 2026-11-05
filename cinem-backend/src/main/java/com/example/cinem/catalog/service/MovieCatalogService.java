package com.example.cinem.catalog.service;

import com.example.cinem.catalog.dto.GenreDTO;
import com.example.cinem.catalog.dto.MovieDetailDTO;
import com.example.cinem.catalog.dto.MovieRequest;
import com.example.cinem.catalog.dto.MovieSummaryDTO;
import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.dto.ShowtimeDTO;
import com.example.cinem.catalog.entity.MovieStatus;

import java.time.LocalDate;
import java.util.List;

public interface MovieCatalogService {

    // ---- Public read (UC02) ----

    PageResponse<MovieSummaryDTO> search(MovieStatus status, String query, Integer genreId, String format, int page, int limit);

    MovieDetailDTO getById(Long id);

    List<MovieSummaryDTO> recommended(int limit);

    List<GenreDTO> listGenres();

    List<ShowtimeDTO> showtimes(Long movieId, LocalDate date);

    // ---- Management (UC11) ----

    PageResponse<MovieDetailDTO> manageSearch(MovieStatus status, String query, Integer genreId, String format, int page, int limit);

    MovieDetailDTO create(MovieRequest request, Long actorId);

    MovieDetailDTO update(Long id, MovieRequest request, boolean confirmDurationChange);

    List<MovieDetailDTO> changeStatus(List<Long> ids, MovieStatus status);

    void archive(Long id);

    GenreDTO createGenre(String name);

    GenreDTO renameGenre(Integer id, String name);

    void deleteGenre(Integer id);
}
