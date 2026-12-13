# 🧰 Utilities & Helper Functions (`src/utils/`)

Pure helper functions and formatters shared across the frontend application.

---

## 📂 Core Utility Modules:

* `format.js`: Vietnamese currency, number, percentage, date, and time formatting.
* `movie.js`: Movie status/format labels, poster and trailer helpers, duration and release-date formatting.
* `schedule.js`: Vietnam-local showtime dates, timeline constants, 15-minute buffer, and timeline conversion.
* `showtimeOptimizationValidation.js`: UC17 Monday/current-week validation.
* `pricing.js`: Pricing-rule labels and human-readable conditions.
* `room.js`: Room/seat labels, grid construction, and seat-type cycling.
* `dashboard.js`: Dashboard date ranges, validation, chart ticks, and genre folding.
* `staff.js`, `scanFeedback.js`, `fnbHandover.js`: Staff routes, gate feedback, and F&B handover helpers.
* `adminUser.js`, `sessionToken.js`: Admin labels/date formatting and client-token storage.

The frontend uses regular CSS files under `src/styles/` and component-specific
CSS; it does not use Tailwind or `tailwind-merge`.
