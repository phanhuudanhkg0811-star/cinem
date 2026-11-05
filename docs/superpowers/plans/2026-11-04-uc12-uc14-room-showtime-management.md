# UC12 Rooms & Seats + UC14 Schedule Showtimes (Manager Side) Implementation Plan

> **For agentic workers:** Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let cinema managers create rooms, design seat layouts and schedule showtimes without room conflicts.

**Architecture:** Add `ScreeningRoomService` and `ShowtimeSchedulingService` to the `catalog` package, as named in SAD 4.2. The Admin area gets a seat layout editor and a day timeline. This branch stacks on `feat/movie-catalog` (PR #3).

**Tech Stack:** Same as `2026-11-04-uc02-uc11-movie-catalog.md`.

**Spec:** UCS v2.0 sections UC12 and UC14, SAD section 4.2.

## Scope

This is a first working version. Danh owns the customer seat map and seat locking. This plan owns the manager side.

Out of scope for now:

| Item | Reason |
|---|---|
| Customer seat selection, Redis locks | Danh |
| Recurring showtimes, editing a showtime | Cancel and recreate for now |
| Emergency cancellation of sold showtimes | Needs refunds. Sold showtimes cannot be cancelled yet |
| Clone layout, seat prices | Extension points, later |
| Audio language, audit trail, Redis cache eviction | Later |
| Resizing a saved room | Seat ids must stay stable |

## Global Constraints

The constraints in the UC02/UC11 plan apply. In addition:

- Room types: `ROOM_2D`, `ROOM_3D`, `ROOM_IMAX`. Room status: `ACTIVE`, `MAINTENANCE`.
- Seat types: `STANDARD`, `VIP`, `SWEETBOX`, `BLOCKED`. `BLOCKED` seats have `is_active = false`.
- Rows 1 to 26, labelled A to Z. Columns 1 to 30. `seat_code` is row plus 2-digit column, for example `A01`, matching the seed.
- `total_seats` counts non-`BLOCKED` seats.
- Seat ids never change. Editing a layout updates `seat_type` only. Never delete seats.
- All times use `Asia/Ho_Chi_Minh`. Buffer is 15 minutes. Opening 08:00. Closing 01:00 next day.
- `end_time` is start plus movie duration, without the buffer.
- Do not map `created_at` or `updated_at` on these entities unless needed. The database fills them.
- Write endpoints use `@PreAuthStaff`.

## API Contract

`RoomDTO`: `id, name, roomType, format, totalSeats, status, rowCount, columnCount`

`RoomMatrixDTO`: `id, name, roomType, format, status, rowCount, columnCount, seats: [{ id, seatRow, seatColumn, seatCode, seatType }]`. Seats are sorted by row, then column. **Danh can use this for the customer seat map.**

`ScheduleItemDTO`: `id, movieId, movieTitle, roomId, roomName, format, startTime, endTime, blockedUntil, basePrice, status`. `blockedUntil` is `endTime` plus 15 minutes.

| Method | Path under `/api` | Access | Notes |
|---|---|---|---|
| GET | `/v1/rooms` | Public | Sorted by name |
| GET | `/v1/rooms/{id}/matrix` | Public | 404 if missing |
| POST | `/v1/rooms` | Staff | Body `{ name, roomType, rows, columns, seats: [{ seatRow, seatColumn, seatType }] }`. `seats` lists non-standard seats only. Returns `RoomMatrixDTO`, 201 |
| PUT | `/v1/rooms/{id}` | Staff | Body `{ name, roomType }` |
| PUT | `/v1/rooms/{id}/layout` | Staff | Body `{ seats: [{ id, seatType }] }`, changed seats only. Returns `RoomMatrixDTO` |
| PATCH | `/v1/rooms/{id}/status` | Staff | Body `{ status }` |
| GET | `/v1/showtimes/schedule?date=YYYY-MM-DD` | Staff | All rooms, showtimes starting on that day, including `CANCELLED` |
| POST | `/v1/showtimes` | Staff | Body `{ movieId, roomId, date, startTime: "HH:mm", basePrice }`. Status `SCHEDULED`. Returns `ScheduleItemDTO`, 201 |
| PATCH | `/v1/showtimes/{id}/cancel` | Staff | Returns `ScheduleItemDTO` |

Permit `GET /v1/rooms/**` in `SecurityConfig`. `/v1/showtimes/schedule` falls under the existing public GET matcher, so `@PreAuthStaff` guards it.

## Review Focus

1. Back-to-back showtimes: a start exactly at the previous `blockedUntil` is allowed, one minute earlier is rejected.
2. Two managers saving the same room slot at once: the room row lock must leave only one showtime.
3. A cancelled showtime frees its slot.
4. A showtime after midnight: ending 00:45 with the buffer is allowed, and it stays on the day it started.
5. Sweetbox seats split by a blocked seat are not a pair.

---

### Task 1: Rooms and seats backend

**Files:**
- Create: `catalog/entity/PhysicalSeat.java`, `catalog/repository/ScreeningRoomRepository.java`, `catalog/repository/PhysicalSeatRepository.java`
- Create: `catalog/service/ScreeningRoomService.java`, `catalog/service/impl/ScreeningRoomServiceImpl.java`, `catalog/controller/ScreeningRoomController.java`
- Create DTOs in `catalog/dto/` for the contract above
- Modify: `common/config/SecurityConfig.java`, `supabase/seeds/demo-data.sql` (give room 02 its 30 seats)
- Test: `catalog/service/ScreeningRoomServiceTest.java`

- [ ] **Step 1: Write failing tests**
  - `create_generatesSeatGrid`: 2 rows, 3 columns gives `A01..A03, B01..B03`, `totalSeats` 6.
  - `create_blockedSeatsReduceTotal`.
  - `create_rejectsDuplicateNameIgnoringCase`: `ConflictException`.
  - `create_rejectsOutOfRangeGrid`: rows 27 or columns 31 give 400.
  - `create_rejectsAllBlocked`: `Phòng phải có ít nhất một ghế hoạt động.`
  - `layout_rejectsOddSweetboxRun`: `Ghế Sweetbox phải là hai ghế liền nhau trong cùng hàng.`
  - `layout_rejectsSweetboxSplitByBlockedSeat`.
  - `layout_rejectsSeatFromAnotherRoom`: 400.
  - `layout_rejectsChangedSeatWithUpcomingTicket`: `ConflictException` naming the seat code, nothing saved.
  - `layout_keepsSeatIds`.
  - `update_rejectsTypeChangeWithUpcomingShowtimes`.
  - `status_rejectsMaintenanceWithUpcomingShowtimes`: message contains the count.
  - `status_allowsActivate`.
- [ ] **Step 2: Implement.** A sweetbox run is a maximal group of adjacent `SWEETBOX` seats in a row, and its length must be even. Run this check on the final layout after applying changes. Use a native count on `tickets` joined to `showtimes` for upcoming, non-cancelled showtimes; read the `tickets` columns and statuses from the initial migration.
- [ ] **Step 3: Run** `./mvnw test -Dtest=ScreeningRoomServiceTest`. Expected: PASS.

### Task 2: Showtime scheduling backend

**Files:**
- Rename: `catalog/controller/ShowtimeController.java` to `ShowtimeSchedulingController.java` (SAD name), keeping the public GET
- Create: `catalog/service/ShowtimeSchedulingService.java`, `catalog/service/impl/ShowtimeSchedulingServiceImpl.java`, `catalog/dto/ScheduleItemDTO.java`, `catalog/dto/CreateShowtimeRequest.java`
- Modify: `catalog/repository/ShowtimeRepository.java`, `catalog/repository/ScreeningRoomRepository.java`
- Test: `catalog/service/ShowtimeSchedulingServiceTest.java`

- [ ] **Step 1: Write failing tests**, with a fixed clock like `MovieCatalogServiceTest`
  - `create_computesEndTimeFromDuration`: 14:00 with 125 minutes ends 16:05, `blockedUntil` 16:20, status `SCHEDULED`.
  - `create_rejectsPastStart`.
  - `create_rejectsBeforeOpening`: 07:59 rejected.
  - `create_allowsEndingAtClosing`: blocked until exactly 01:00 next day passes.
  - `create_rejectsAfterClosing`: 01:01 rejected, with message `Suất chiếu phải kết thúc trước giờ đóng cửa (01:00).`
  - `create_rejectsRoomInMaintenance`.
  - `create_rejectsArchivedMovie`, `create_rejectsComingSoonBeforeRelease`, `create_allowsComingSoonFromRelease`.
  - `create_rejectsFormatMovieDoesNotHave`: IMAX room, movie with `2D` only.
  - `create_conflictNamesMovieAndEarliestStart`: `ConflictException` containing the movie title and `16:10`.
  - `create_earliestStartSkipsChainedShowtimes`: earliest time walks past back-to-back showtimes.
  - `create_allowsStartExactlyAtBlockedUntil`.
  - `create_locksRoomBeforeCheckingConflicts`: `findByIdForUpdate` is called.
  - `cancel_setsCancelled`, `cancel_rejectsStartedShowtime`, `cancel_rejectsShowtimeWithTickets`.
- [ ] **Step 2: Implement.** `ScreeningRoomRepository.findByIdForUpdate(Long)` uses `@Lock(PESSIMISTIC_WRITE)`. Conflict query: same room, status `SCHEDULED` or `OPEN_BOOKING`, `startTime < newEnd + 15m` and `endTime > newStart - 15m`. Earliest start: walk that room's later showtimes from the conflict until a gap fits the new block.
- [ ] **Step 3: Run** `./mvnw test -Dtest='ShowtimeSchedulingServiceTest,ScreeningRoomServiceTest,MovieCatalog*Test'`. Expected: PASS.

### Task 3: Admin rooms

**Files:**
- Create: `src/pages/admin/AdminRoomsPage.jsx`, `src/components/admin/SeatLayoutEditor.jsx`, `src/components/admin/RoomFormModal.jsx`
- Modify: `src/services/catalogService.js`, `src/components/admin/AdminLayout.jsx`, `src/routes/AppRoutes.jsx`, `src/styles/admin.css`

- [ ] **Step 1:** Add service functions `getRooms()`, `getRoomMatrix(id)`, `createRoom(body)`, `updateRoom(id, body)`, `saveRoomLayout(id, seats)`, `changeRoomStatus(id, status)`.
- [ ] **Step 2:** Build `/admin/rooms`: table of name, format, seats, status, with Add, Edit, Edit Layout, Set Maintenance or Activate.
- [ ] **Step 3:** Build `SeatLayoutEditor`: pick a seat type, click seats to paint them. Shows a screen bar, row labels, legend and counters per type. Works up to 26 by 30 with horizontal scroll inside the editor only.
- [ ] **Step 4:** New room: form, then Generate Layout builds the grid in memory, then Save calls `createRoom` with non-standard seats. Existing room: load the matrix, Save sends changed seats only.
- [ ] **Step 5:** Ask `Bỏ các thay đổi chưa lưu?` when closing with unsaved changes.
- [ ] **Step 6: Verify** `npm run lint && npm run build`.

### Task 4: Admin showtime timeline

**Files:**
- Create: `src/pages/admin/AdminShowtimesPage.jsx`, `src/components/admin/ShowtimeFormModal.jsx`
- Modify: `src/services/catalogService.js`, `src/components/admin/AdminLayout.jsx`, `src/routes/AppRoutes.jsx`, `src/styles/admin.css`

- [ ] **Step 1:** Add `getSchedule(date)`, `createShowtime(body)`, `cancelShowtime(id)`.
- [ ] **Step 2:** Build `/admin/showtimes`: date picker defaulting to today, one timeline row per room from 08:00 to 25:00, each showtime a block from `startTime` to `blockedUntil` with the buffer visibly lighter. Cancelled blocks are muted. The timeline scrolls horizontally inside its own container.
- [ ] **Step 3:** Build `ShowtimeFormModal`: date, active room, movie (not archived), start time, base price (default 90000). Show the computed end time and blocked-until time before saving.
- [ ] **Step 4:** Show a 409 message inside the modal, keeping the entered values. Clicking a block shows its details and a Cancel action with confirmation.
- [ ] **Step 5: Verify** `npm run lint && npm run build`.

### Task 5: End-to-end check

- [ ] Run on real PostgreSQL. Check Review Focus 1, 3, 4, 5, and two parallel `POST /v1/showtimes` calls for Review Focus 2.
- [ ] Check in the browser: create a room, paint seats, save, reload, edit, set maintenance, schedule, conflict message, cancel, then see the showtime on the customer movie page.
- [ ] Update `docs/api/api-specification.md` and `catalog/README.md`.
