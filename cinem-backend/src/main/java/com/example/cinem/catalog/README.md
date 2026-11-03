# 🎬 Theater Catalog Bounded Context (`com.example.cinem.catalog`)

Covers **UC02: Search & View Movies**, **UC11: Manage Movie Catalog**, **UC12: Manage Rooms & Seats**, and **UC14: Schedule Showtimes**.

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `MovieCatalogController.java`: Mapped under `/api/v1/movies`:
    * `GET /`: Search and filter movies by status (`NOW_SHOWING`, `COMING_SOON`), genre, and title.
    * `GET /{id}`: Detailed movie metadata, trailer, and synopsis.
    * `POST /`, `PUT /{id}`, `DELETE /{id}`: Admin movie catalog management.
  * `ScreeningRoomController.java`: Mapped under `/api/v1/rooms`:
    * `GET /`: List auditoriums (2D, 3D, IMAX).
    * `GET /{id}/matrix`: Returns physical seat grid layout.
    * `POST /`: Configures room layout and seat tiers.
  * `ShowtimeSchedulingController.java`: Mapped under `/api/v1/showtimes`:
    * `GET /`: Showtimes filtered by movie and date.
    * `POST /`: Schedules new showtime with conflict collision detector (< 300ms) + 15m buffer.
* **`service/`** & **`service/impl/`**:
  * `MovieCatalogService.java`: Movie filtering, lifecycle state management, event publishing for RAG re-indexing.
  * `ScreeningRoomService.java`: Room setup and seat matrix generation.
  * `ShowtimeSchedulingService.java`: Showtime collision detection and schedule creation.
* **`repository/`**:
  * `MovieRepository.java`, `GenreRepository.java`.
  * `ScreeningRoomRepository.java`, `PhysicalSeatRepository.java`.
  * `ShowtimeRepository.java`: Custom JPQL/native queries for schedule overlap validation.
* **`entity/`**:
  * `Movie.java`, `Genre.java`, `ScreeningRoom.java`, `PhysicalSeat.java`, `Showtime.java`.
* **`dto/`** (Java 21 Records):
  * `CreateMovieRequest.java`, `MovieSummaryDTO.java`, `MovieDetailDTO.java`.
  * `RoomLayoutRequest.java`, `RoomMatrixDTO.java`, `CreateShowtimeRequest.java`, `ShowtimeDTO.java`.

