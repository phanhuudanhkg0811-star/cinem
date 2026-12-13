# Theater catalog bounded context

Package `com.example.cinem.catalog` implements movie, genre, room/seat-layout,
and showtime scheduling behavior for UC02, UC11, UC12, and UC14.

## Controllers and public paths

- `MovieCatalogController` -> `/api/v1/movies`: public search/detail,
  recommendations and genres; admin management, status changes, archive, and
  genre CRUD.
- `ScreeningRoomController` -> `/api/v1/rooms`: room listing, seat matrix,
  create/update, layout update, and room status changes.
- `ShowtimeSchedulingController` -> `/api/v1/showtimes`: public showtime and
  schedule reads, admin creation, and cancellation.

## Implementation structure

- `service/` and `service/impl/` contain movie, room, and scheduling business
  rules, including collision checks and the 15-minute turnaround buffer.
- `repository/` contains the movie, genre, room, physical-seat, and showtime
  repositories used by those services.
- `entity/` contains `Movie`, `Genre`, `ScreeningRoom`, `PhysicalSeat`, and
  `Showtime`.
- `dto/` contains the Java record request/response types, including
  `MovieSummaryDTO`, `MovieDetailDTO`, `RoomMatrixDTO`, `ScheduleItemDTO`, and
  `ShowtimeDTO`.

`MovieCatalogService` publishes `MovieChangedEvent` for downstream indexing;
the event is not itself a RAG store. Existing Docker volumes do not replay new
SQL migrations automatically, so apply a new catalog migration with
`make db-migrate` when required.
