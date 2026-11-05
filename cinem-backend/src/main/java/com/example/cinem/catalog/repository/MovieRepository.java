package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.MovieStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface MovieRepository extends JpaRepository<Movie, Long> {

      List<Movie> findByStatus(MovieStatus status);

      /**
       * Returns movie ids matching the filters, best match first.
       * {@code query} is the trimmed raw text, {@code likeQuery} the same text
       * escaped for LIKE.
       * Both are null when there is no text query.
       */
      @Query(value = """
                  SELECT m.id FROM movies m
                  WHERE (CAST(:includeArchived AS boolean) = TRUE OR m.status <> 'ARCHIVED')
                    AND (CAST(:status AS text) IS NULL OR m.status = CAST(:status AS text))
                    AND (CAST(:genreId AS integer) IS NULL OR EXISTS (
                          SELECT 1 FROM movie_genres mg
                          WHERE mg.movie_id = m.id AND mg.genre_id = CAST(:genreId AS integer)))
                    AND (CAST(:movieFormat AS text) IS NULL OR EXISTS (
                          SELECT 1 FROM movie_formats mf
                          WHERE mf.movie_id = m.id AND mf."format" = CAST(:movieFormat AS text)))
                    AND (CAST(:query AS text) IS NULL
                         OR immutable_unaccent(lower(m.title))
                              LIKE '%' || immutable_unaccent(lower(CAST(:likeQuery AS text))) || '%' ESCAPE '\\\\'
                         OR word_similarity(immutable_unaccent(lower(CAST(:query AS text))),
                                            immutable_unaccent(lower(m.title))) > 0.4)
                  ORDER BY
                    CASE WHEN CAST(:query AS text) IS NULL THEN 0
                         ELSE word_similarity(immutable_unaccent(lower(CAST(:query AS text))),
                                              immutable_unaccent(lower(m.title))) END DESC,
                    m.release_date DESC, m.id DESC
                  """, countQuery = """
                  SELECT COUNT(*) FROM movies m
                  WHERE (CAST(:includeArchived AS boolean) = TRUE OR m.status <> 'ARCHIVED')
                    AND (CAST(:status AS text) IS NULL OR m.status = CAST(:status AS text))
                    AND (CAST(:genreId AS integer) IS NULL OR EXISTS (
                          SELECT 1 FROM movie_genres mg
                          WHERE mg.movie_id = m.id AND mg.genre_id = CAST(:genreId AS integer)))
                    AND (CAST(:movieFormat AS text) IS NULL OR EXISTS (
                          SELECT 1 FROM movie_formats mf
                          WHERE mf.movie_id = m.id AND mf."format" = CAST(:movieFormat AS text)))
                    AND (CAST(:query AS text) IS NULL
                         OR immutable_unaccent(lower(m.title))
                              LIKE '%' || immutable_unaccent(lower(CAST(:likeQuery AS text))) || '%' ESCAPE '\\\\'
                         OR word_similarity(immutable_unaccent(lower(CAST(:query AS text))),
                                            immutable_unaccent(lower(m.title))) > 0.4)
                  """, nativeQuery = true)
      Page<Long> searchIds(@Param("includeArchived") boolean includeArchived,
                  @Param("status") String status,
                  @Param("genreId") Integer genreId,
                  @Param("movieFormat") String format,
                  @Param("query") String query,
                  @Param("likeQuery") String likeQuery,
                  Pageable pageable);

      @EntityGraph(attributePaths = "genres")
      @Query("select m from Movie m where m.id in :ids")
      List<Movie> findAllWithDetailsByIdIn(@Param("ids") Collection<Long> ids);

      /** Rows of {movieId, average rating} for movies that have reviews. */
      @Query(value = """
                  SELECT r.movie_id, AVG(r.rating_stars)
                  FROM movie_reviews r
                  WHERE r.movie_id IN (:ids)
                  GROUP BY r.movie_id
                  """, nativeQuery = true)
      List<Object[]> averageRatings(@Param("ids") Collection<Long> ids);

      @Query("""
                  select count(m) > 0 from Movie m
                  where lower(m.title) = lower(:title)
                    and m.releaseDate = :releaseDate
                    and m.id <> coalesce(:excludeId, -1L)
                  """)
      boolean existsDuplicate(@Param("title") String title,
                  @Param("releaseDate") LocalDate releaseDate,
                  @Param("excludeId") Long excludeId);

      @Query(value = """
                  SELECT m.id FROM movies m
                  LEFT JOIN movie_reviews r ON r.movie_id = m.id
                  WHERE m.status = 'NOW_SHOWING'
                  GROUP BY m.id, m.release_date
                  ORDER BY COALESCE(AVG(r.rating_stars), 0) DESC, m.release_date DESC, m.id DESC
                  LIMIT :limit
                  """, nativeQuery = true)
      List<Long> findRecommendedIds(@Param("limit") int limit);
}
