# UC02 Search & View Movies + UC11 Manage Movie Catalog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let guests search and view movies from real data, and let cinema managers run the movie catalog from an Admin page.

**Architecture:** Fill the empty `catalog` package with the classes named in SAD 4.2 (controller, service, repository, entity, dto). Search is one native PostgreSQL query using `pg_trgm` and `unaccent`. The frontend replaces mock movie data with `catalogService.js` and adds customer pages plus an isolated Admin area.

**Tech Stack:** Java 21, Spring Boot 4.1.1, Spring Data JPA, PostgreSQL 16, React 19, Vite 8, axios, react-router-dom 7.

**Spec:** UCS v2.0 sections UC02 and UC11, SAD section 4.2, `docs/api/api-specification.md` section 2.2.

## Scope

In scope: UC02 (search, filter, detail, Film Strip showtimes, not-found fallback), UC11 (add, edit, status, archive, genres).

Out of scope, by agreement or dependency:

| Item | Reason |
|---|---|
| Seat map, seat lock, UC03, UC12 seat editor | Danh keeps the seat work |
| Showtime create/cancel (UC14) | Next task. This plan only reads showtimes |
| "Sold Out" badge | Needs seat status from UC03 |
| Poster file upload | R0.1 stores a poster URL. Storage comes later |
| Real login in `AuthContext` | UC01 frontend is a separate pick. Admin gets its own small login |
| Ambient TV mode, AI review widget, Hero and QuickBooking data | Not part of this request |
| 300-second client cache | Conflicts with UC11 "changes visible immediately" |

## Global Constraints

- Base package is `com.example.cinem`. Server context path is `/api`, so controllers map `/v1/...`.
- Spring Security matchers see paths **without** `/api`.
- Every response uses `ApiResponse<T>`. Errors use the exceptions in `common/exception`.
- Never return JPA entities. DTOs are Java records.
- Status values: `NOW_SHOWING`, `COMING_SOON`, `ARCHIVED`. Age ratings: `P`, `K`, `T13`, `T16`, `T18`. Formats: `2D`, `3D`, `IMAX`.
- Duration is 1 to 300 minutes.
- User-facing messages are Vietnamese. Code, commits and docs are English.
- Do not touch `ticketing`, `identity` or seat code.
- Manager role: seed data gives managers `ROLE_STAFF`, so write endpoints use `@PreAuthStaff` (admin and staff).
- CI must pass: `npm run lint`, `npm run build`, `./mvnw compile test-compile -B`.

## API Contract

Backend and frontend both build against this section.

Paged responses: `{ items, page, limit, totalItems, totalPages }`. `page` starts at 1, `limit` defaults to 12 and is clamped to 1..50.

`MovieSummaryDTO`: `id, title, synopsis, durationMinutes, releaseDate, posterUrl, backdropUrl, trailerUrl, ageRating, status, genres: [{id, name}], formats: [string], averageRating (number or null)`

`MovieDetailDTO`: all of the above plus `director, castMembers, language, subtitle`.

`GenreDTO`: `id, name, slug, movieCount`

`ShowtimeDTO`: `id, movieId, roomId, roomName, format, startTime, endTime, basePrice, status`. `format` is `2D`, `3D` or `IMAX`, derived from `room_type`.

`MovieRequest` (create and update body): `title, synopsis, durationMinutes, releaseDate, genreIds: [int], formats: [string], ageRating, language, subtitle, director, castMembers, posterUrl, backdropUrl, trailerUrl, status`. `status` is used on create only.

| Method | Path under `/api` | Access | Notes |
|---|---|---|---|
| GET | `/v1/movies?status&query&genreId&format&page&limit` | Public | Never returns `ARCHIVED`. `status=ARCHIVED` gives 400 |
| GET | `/v1/movies/recommended?limit=4` | Public | `NOW_SHOWING`, highest average rating, then newest |
| GET | `/v1/movies/{id}` | Public | Archived or missing gives 404 |
| GET | `/v1/movies/genres` | Public | |
| GET | `/v1/showtimes?movieId&date=YYYY-MM-DD` | Public | Day in `Asia/Ho_Chi_Minh`, status `SCHEDULED` or `OPEN_BOOKING`, not started yet, sorted by start time |
| GET | `/v1/movies/manage?status&query&genreId&format&page&limit` | Staff | Includes `ARCHIVED`, returns `MovieDetailDTO` |
| POST | `/v1/movies` | Staff | 201. Duplicate title and release date gives 409 |
| PUT | `/v1/movies/{id}?confirmDurationChange=false` | Staff | See Task 3 |
| PATCH | `/v1/movies/status` | Staff | Body `{ ids: [long], status }`, all or nothing |
| DELETE | `/v1/movies/{id}` | Staff | Soft archive |
| POST | `/v1/movies/genres` | Staff | Body `{ name }`, 201 |
| PUT | `/v1/movies/genres/{id}` | Staff | Body `{ name }` |
| DELETE | `/v1/movies/genres/{id}` | Staff | 409 while movies use it |

## Review Focus

1. Vietnamese without accents: `hanh tinh cat` must find `Dune: Hành Tinh Cát - Phần Hai`. Test in Task 7.
2. Search text containing `%`, `_` or `\` must be literal, not wildcards. Test in Task 1 and Task 7.
3. Blank `query` of spaces behaves as no query. Test in Task 2.
4. Bad input (`/movies/abc`, `status=FOO`, malformed JSON) returns 400, not 500. Test in Task 2 and Task 7.
5. Backend down: customer pages show an error state and the layout stays intact. Test in Task 7.

---

### Task 1: Schema, entities, search query

**Files:**
- Create: `supabase/migrations/20261105000000_extend_movie_catalog.sql`
- Modify: `supabase/seeds/demo-data.sql`
- Create in `catalog/entity/`: `Movie.java`, `Genre.java`, `MovieStatus.java`, `AgeRating.java`, `ScreeningRoom.java`, `Showtime.java`
- Create in `catalog/repository/`: `MovieRepository.java`, `GenreRepository.java`, `ShowtimeRepository.java`
- Create: `catalog/service/MovieSearchText.java`
- Test: `cinem-backend/src/test/java/com/example/cinem/catalog/service/MovieSearchTextTest.java`

**Interfaces:**
- Produces: the entities above, and `MovieSearchText.normalize(String) -> String` (null when blank) and `MovieSearchText.escapeLike(String) -> String`.
- Produces: `Page<Long> MovieRepository.searchIds(boolean includeArchived, String status, Integer genreId, String format, String query, String likeQuery, Pageable pageable)`.

- [ ] **Step 1: Write the migration**

Add to `movies`: `director VARCHAR(255)`, `cast_members TEXT`, `language VARCHAR(50)`, `subtitle VARCHAR(50)`, `backdrop_url VARCHAR(500)`, `created_by BIGINT REFERENCES users(id) ON DELETE SET NULL`.

Create `movie_formats(movie_id BIGINT REFERENCES movies ON DELETE CASCADE, format VARCHAR(10) CHECK (format IN ('2D','3D','IMAX')), PRIMARY KEY (movie_id, format))` and backfill `2D` for existing movies.

Enable `unaccent`. Create `immutable_unaccent(text)` as an `IMMUTABLE` SQL function that calls `public.unaccent('public.unaccent', $1)`. Create GIN index `idx_movies_title_unaccent_trgm` on `immutable_unaccent(lower(title)) gin_trgm_ops`.

- [ ] **Step 2: Update demo data**

Insert `movie_formats` for every seeded movie (`IMAX` as well for Dune). Add 7 days of `OPEN_BOOKING` showtimes for Dune in the IMAX room and one other `NOW_SHOWING` movie in the 2D room, using `generate_series`, so the Film Strip has data.

- [ ] **Step 3: Write the failing test `MovieSearchTextTest`**

```java
assertNull(MovieSearchText.normalize("   "));
assertEquals("dune", MovieSearchText.normalize("  dune "));
assertEquals("100\\%", MovieSearchText.escapeLike("100%"));
assertEquals("a\\_b", MovieSearchText.escapeLike("a_b"));
assertEquals("a\\\\b", MovieSearchText.escapeLike("a\\b"));
```

- [ ] **Step 4: Run it and see it fail**

Run: `./mvnw test -Dtest=MovieSearchTextTest`
Expected: compile failure, `MovieSearchText` not found.

- [ ] **Step 5: Implement `MovieSearchText`, entities and repositories**

`Movie` maps `genres` as `@ManyToMany` over `movie_genres`, `formats` as `@ElementCollection Set<String>` over `movie_formats`, and uses the same auditing as `User`. `Genre.id` is `Integer`. `Showtime` has `@ManyToOne(LAZY)` to `ScreeningRoom`, and `movieId` as a plain column.

`searchIds` is a native query with a `countQuery`. Cast nullable parameters, for example `CAST(:status AS text) IS NULL`, or PostgreSQL cannot infer their type. Title condition:

```sql
immutable_unaccent(lower(m.title)) LIKE '%' || immutable_unaccent(lower(:likeQuery)) || '%' ESCAPE '\'
OR word_similarity(immutable_unaccent(lower(:query)), immutable_unaccent(lower(m.title))) > 0.4
```

Order by `word_similarity` descending when there is a query, then `release_date DESC`, `id DESC`.

Also add:
- `List<Movie> findAllWithDetailsByIdIn(Collection<Long>)` using `@EntityGraph` on `genres`.
- `List<Object[]> averageRatings(Collection<Long> ids)` over `movie_reviews.rating_stars`.
- `boolean existsDuplicate(title, releaseDate, excludeId)`, case-insensitive.
- `List<Long> findRecommendedIds(int limit)`.
- `GenreRepository.findByNameIgnoreCase`, plus a count of movies per genre.
- `ShowtimeRepository.countUpcomingByMovieId(movieId, now)` counting `SCHEDULED` and `OPEN_BOOKING`.
- `ShowtimeRepository.findForMovieBetween(movieId, from, to)` fetching `room`.

- [ ] **Step 6: Run the test**

Run: `./mvnw test -Dtest=MovieSearchTextTest`
Expected: PASS.

- [ ] **Step 7: Commit**

`feat(db): extend movie schema for catalog and accent-insensitive search`, then `feat(be): add catalog entities and repositories`.

### Task 2: Public read API

**Files:**
- Create in `catalog/dto/`: `PageResponse.java`, `GenreRefDTO.java`, `GenreDTO.java`, `MovieSummaryDTO.java`, `MovieDetailDTO.java`, `ShowtimeDTO.java`
- Create: `catalog/service/MovieCatalogService.java`, `catalog/service/impl/MovieCatalogServiceImpl.java`
- Create: `catalog/controller/MovieCatalogController.java`, `catalog/controller/ShowtimeController.java`
- Modify: `common/config/SecurityConfig.java`, `common/exception/GlobalExceptionHandler.java`
- Test: `src/test/java/com/example/cinem/catalog/service/MovieCatalogServiceTest.java`

**Interfaces:**
- Consumes: Task 1 repositories.
- Produces: `PageResponse<MovieSummaryDTO> search(MovieStatus status, String query, Integer genreId, String format, int page, int limit)`, `MovieDetailDTO getById(Long id)`, `List<MovieSummaryDTO> recommended(int limit)`, `List<GenreDTO> listGenres()`, `List<ShowtimeDTO> showtimes(Long movieId, LocalDate date)`.

- [ ] **Step 1: Write failing Mockito tests**

Follow the style of `AuthenticationServiceTest`:
- `search_rejectsArchivedStatus`: `BadRequestException`.
- `search_blankQueryIsTreatedAsNoQuery`: repository receives null `query` and null `likeQuery`.
- `search_clampsPageAndLimit`: `page=0, limit=1000` requests page index 0, size 50.
- `search_keepsRepositoryOrder`: ids `[3,1,2]` stay in that order after loading.
- `getById_archivedMovieIsNotFound`: `ResourceNotFoundException`.
- `showtimes_usesVietnamDayBoundaries`: date `2026-11-05` queries from `2026-11-04T17:00:00Z` to `2026-11-05T17:00:00Z`.

- [ ] **Step 2: Run them and see them fail**

Run: `./mvnw test -Dtest=MovieCatalogServiceTest`
Expected: compile failure.

- [ ] **Step 3: Implement the service, DTOs and controllers**

`showtimes` lower bound is the later of the day start and now. Map `ROOM_2D` to `2D`, `ROOM_3D` to `3D`, `ROOM_IMAX` to `IMAX`.

- [ ] **Step 4: Update security and error handling**

In `SecurityConfig`, permit `/v1/auth/**` (the existing `/api/v1/auth/**` matcher never matches because the context path is stripped), and permit `GET /v1/movies/**` and `GET /v1/showtimes/**`. `/v1/movies/manage` stays protected by `@PreAuthStaff`.

In `GlobalExceptionHandler`, return 400 for `MethodArgumentTypeMismatchException`, `HttpMessageNotReadableException` and `MissingServletRequestParameterException`.

- [ ] **Step 5: Run the tests**

Run: `./mvnw test -Dtest=MovieCatalogServiceTest`
Expected: PASS.

- [ ] **Step 6: Commit**

`feat(be): add public movie search and detail api`

### Task 3: Manage catalog API

**Files:**
- Create in `catalog/dto/`: `MovieRequest.java`, `MovieStatusRequest.java`, `GenreRequest.java`
- Create: `catalog/event/MovieChangedEvent.java`
- Modify: `MovieCatalogService.java`, `MovieCatalogServiceImpl.java`, `MovieCatalogController.java`
- Test: `src/test/java/com/example/cinem/catalog/service/MovieCatalogManageTest.java`

**Interfaces:**
- Consumes: Task 1 and Task 2.
- Produces: `MovieChangedEvent(Long movieId, ChangeType changeType)` with `CREATED, UPDATED, STATUS_CHANGED, ARCHIVED`, published through `ApplicationEventPublisher` for Component 4.5.
- Produces: `create(MovieRequest, Long actorId)`, `update(Long id, MovieRequest, boolean confirmDurationChange)`, `changeStatus(List<Long> ids, MovieStatus status)`, `archive(Long id)`, `manageSearch(...)`, `createGenre(String)`, `renameGenre(Integer, String)`, `deleteGenre(Integer)`.

- [ ] **Step 1: Write failing tests with these exact messages**

- `create_rejectsDuplicate`: `ConflictException`, message `Phim này đã tồn tại trong danh mục.`
- `create_rejectsArchivedInitialStatus`: `BadRequestException`.
- `create_rejectsUnknownGenre`: `BadRequestException`.
- `create_publishesEvent`: one `CREATED` event, `createdBy` equals actor id.
- `update_durationChangeWithUpcomingNeedsConfirm`: unconfirmed with 2 upcoming gives `ConflictException` containing `2 suất chiếu sắp tới`, and nothing is saved.
- `update_confirmedDurationChangeSaves`.
- `changeStatus_allowsComingSoonToNowShowing`.
- `changeStatus_rejectsNowShowingToComingSoon`: `BadRequestException`, nothing is saved even when other ids are valid.
- `changeStatus_rejectsArchivedTargetAndArchivedMovies`.
- `changeStatus_missingIdIsNotFound`.
- `archive_rejectsUpcomingShowtimes`: `ConflictException` containing `Không thể lưu trữ` and the count.
- `archive_setsArchivedAndPublishes`.
- `createGenre_rejectsDuplicateIgnoringCase`.
- `deleteGenre_rejectsGenreInUse`: `ConflictException` containing the movie count.

- [ ] **Step 2: Run them and see them fail**

Run: `./mvnw test -Dtest=MovieCatalogManageTest`
Expected: compile failure.

- [ ] **Step 3: Implement**

`MovieRequest` validation: `@NotBlank title`, `@Min(1) @Max(300) durationMinutes`, `@NotNull releaseDate`, `@NotEmpty genreIds`, `@NotEmpty formats` with `@Pattern("2D|3D|IMAX")` elements, `@NotNull ageRating`, `@Size` matching column lengths, and an `http` or `https` URL check on `posterUrl`, `backdropUrl`, `trailerUrl` when present. Trim `title`. Genre slugs are generated without accents, using `đ` to `d`.

- [ ] **Step 4: Run all tests**

Run: `./mvnw test -Dtest='MovieCatalog*Test,MovieSearchTextTest'`
Expected: PASS.

- [ ] **Step 5: Commit**

`feat(be): add movie catalog management api`

### Task 4: Frontend data layer, Home and SearchModal

**Files:**
- Create: `src/api/httpClient.js`, `src/services/catalogService.js`, `src/utils/movie.js`
- Modify: `src/components/home/NowShowingRail.jsx`, `src/components/home/ComingSoonList.jsx`, `src/components/common/SearchModal.jsx`, `src/pages/customer/HomePage.jsx`

**Interfaces:**
- Produces: `httpClient` (axios, `baseURL` from `VITE_API_BASE_URL` or `/api`, unwraps `ApiResponse.data`, rejects with `Error` whose `message` is the server message and `status` is the HTTP status).
- Produces in `catalogService.js`: `searchMovies(params)`, `getMovie(id)`, `getRecommendedMovies(limit)`, `getGenres()`, `getShowtimes(movieId, date)`, `manageMovies(params)`, `createMovie(body)`, `updateMovie(id, body, confirmDurationChange)`, `changeMovieStatus(ids, status)`, `archiveMovie(id)`, `createGenre(name)`, `renameGenre(id, name)`, `deleteGenre(id)`.
- Produces in `movie.js`: `youtubeId(url)`, `posterOf(movie)` (with an inline placeholder), `formatDuration(minutes)`.

- [ ] **Step 1: Implement the data layer**
- [ ] **Step 2: Load `NowShowingRail` and `ComingSoonList` from the API**, with loading and error states. Cards link to `/movies/:id`. "Xem tất cả phim" links to `/movies`.
- [ ] **Step 3: Move `SearchModal` movies to the API** with a 250 ms debounce, ignoring stale responses. Cinemas stay mock until a cinema API exists. Selecting a movie goes to `/movies/:id`.
- [ ] **Step 4: Verify**

Run: `npm run lint && npm run build`
Expected: no errors.

- [ ] **Step 5: Commit**

`feat(fe): load home rails and search from catalog api`

### Task 5: Customer movie pages

**Files:**
- Create: `src/pages/customer/MoviesPage.jsx`, `src/pages/customer/MovieDetailPage.jsx`, `src/components/movie/FilmStrip.jsx`, `src/components/movie/MovieCard.jsx`, `src/styles/catalog.css`
- Modify: `src/routes/AppRoutes.jsx`

**Interfaces:**
- Consumes: Task 4 services.
- Produces: routes `/movies` and `/movies/:id`.

- [ ] **Step 1: Build `MoviesPage`**: status tabs, keyword input (debounced), genre chips, format filter, 12-card grid, pagination, filters kept in the URL query string.
- [ ] **Step 2: Add the not-found flow**: message `Không tìm thấy phim phù hợp. Mời bạn xem các phim đang chiếu nổi bật bên dưới.` plus 4 cards from `getRecommendedMovies(4)`.
- [ ] **Step 3: Build `MovieDetailPage`**: backdrop, poster, synopsis, director, cast, duration, age badge, trailer through `TrailerModal`, 7-day `FilmStrip`, showtimes grouped by format. Missing movie shows a not-found state with a link to `/movies`.
- [ ] **Step 4: Showtime click** shows the toast `Chọn ghế sẽ có khi UC03 hoàn thành.` Danh replaces this when the seat flow lands.
- [ ] **Step 5: Verify**

Run: `npm run lint && npm run build`
Expected: no errors. Layout works at 375px, 768px and 1440px, in dark and light themes.

- [ ] **Step 6: Commit**

`feat(fe): add movie list and detail pages`

### Task 6: Admin movie catalog

**Files:**
- Create: `src/services/adminSession.js`, `src/pages/admin/AdminLoginPage.jsx`, `src/pages/admin/AdminMoviesPage.jsx`, `src/pages/admin/AdminGenresPage.jsx`, `src/components/admin/AdminLayout.jsx`, `src/components/admin/MovieFormModal.jsx`, `src/routes/AdminRoute.jsx`, `src/styles/admin.css`
- Modify: `src/routes/AppRoutes.jsx`, `src/api/httpClient.js`

**Interfaces:**
- Consumes: Task 4 services.
- Produces: `adminSession.login(email, password)`, `getToken()`, `getUser()`, `logout()`. Storage key `cinem_admin_session`. `httpClient` sends the token only when it exists, and a 401 on a manage call clears the session and redirects to `/admin/login`.

- [ ] **Step 1: Build login and guard**: `POST /v1/auth/login`. `AdminRoute` allows `ROLE_ADMIN` and `ROLE_STAFF`, otherwise redirects to `/admin/login`.
- [ ] **Step 2: Build `AdminLayout`**: sidebar (Phim, Thể loại), header, logout.
- [ ] **Step 3: Build `AdminMoviesPage`**: table of poster, title, genres, duration, release date, formats, status; search and status, genre, format filters; pagination; row checkboxes with bulk status change; edit and archive actions.
- [ ] **Step 4: Build `MovieFormModal`** with inline field errors from the 400 response. On the duration warning (409 on update), show a confirm dialog and resend with `confirmDurationChange=true`.
- [ ] **Step 5: Build `AdminGenresPage`**: list with movie counts, add, rename, delete, showing server errors.
- [ ] **Step 6: Verify**

Run: `npm run lint && npm run build`
Expected: no errors.

- [ ] **Step 7: Commit**

`feat(fe): add admin movie catalog pages`

### Task 7: End-to-end check and docs

**Files:**
- Modify: `docs/api/api-specification.md`, `cinem-backend/src/main/java/com/example/cinem/catalog/README.md`

- [ ] **Step 1: Run backend and database** with migrations and seed loaded.
- [ ] **Step 2: Check the API**
  - `query=hanh tinh cat` finds Dune. `query=%` finds nothing.
  - `/v1/movies/abc` and `status=FOO` return 400.
  - `POST /v1/movies` without a token returns 401, with a customer token returns 403.
  - `POST /v1/auth/login` works without a token.
- [ ] **Step 3: Check the UI in a browser**: search, filter, detail, Film Strip, admin add, edit, status, archive. Archived movie disappears from `/movies`.
- [ ] **Step 4: Stop the backend** and confirm customer pages show the error state.
- [ ] **Step 5: Update the docs**, then run `./mvnw test`, `npm run lint`, `npm run build`.
- [ ] **Step 6: Commit**

`docs: update catalog api specification`
