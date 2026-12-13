"""Read-only PostgreSQL queries used by the UC17 forecast service.

The module deliberately returns plain dictionaries.  The predictor and
optimizer can therefore add their own Python-side fields without coupling the
database layer to pandas or to FastAPI response models.
"""

from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta
import os
from pathlib import Path
from typing import Any, Sequence

import psycopg

from ML.uc17.features import TIME_SLOTS, slot_for_clock


VIETNAM_ZONE = "Asia/Ho_Chi_Minh"
DEFAULT_BASE_PRICE = 90000
ROOM_TYPES = ("ROOM_2D", "ROOM_3D", "ROOM_IMAX")
TRAINING_ROWS_SQL = Path(__file__).resolve().parents[1] / "sql" / "uc17_training_rows.sql"


def database_connection() -> psycopg.Connection[Any]:
    """Open PostgreSQL using UC17_DATABASE_URL or the POSTGRES_* variables."""

    database_url = os.getenv("UC17_DATABASE_URL")
    if database_url:
        return psycopg.connect(database_url)

    password = os.getenv("POSTGRES_PASSWORD", "")
    if not password:
        raise RuntimeError(
            "Set UC17_DATABASE_URL or POSTGRES_PASSWORD before starting the UC17 service."
        )

    return psycopg.connect(
        host=os.getenv("POSTGRES_HOST", "localhost"),
        port=int(os.getenv("POSTGRES_PORT", "5433")),
        dbname=os.getenv("POSTGRES_DB", "cinem_db"),
        user=os.getenv("POSTGRES_USER", "cinem_user"),
        password=password,
    )


def _column_name(column: Any) -> str:
    name = getattr(column, "name", None)
    return str(name if name is not None else column[0])


def _execute_read(
    connection: Any,
    query: str,
    params: Sequence[Any] | None = None,
) -> list[dict[str, Any]]:
    """Execute one SELECT/WITH query and convert rows to dictionaries."""

    with connection.cursor() as cursor:
        if params is None:
            cursor.execute(query)
        else:
            cursor.execute(query, params)
        if cursor.description is None:
            return []
        columns = [_column_name(column) for column in cursor.description]
        return [dict(zip(columns, row, strict=True)) for row in cursor.fetchall()]


ROOMS_SQL = f"""
SELECT
    r.id AS room_id,
    r.name AS room_name,
    r.room_type,
    CASE r.room_type
        WHEN 'ROOM_3D' THEN '3D'
        WHEN 'ROOM_IMAX' THEN 'IMAX'
        ELSE '2D'
    END AS format,
    COUNT(ps.id) FILTER (WHERE ps.is_active = TRUE)::bigint AS active_seats
FROM screening_rooms r
LEFT JOIN physical_seats ps ON ps.room_id = r.id
WHERE r.status = 'ACTIVE'
GROUP BY r.id, r.name, r.room_type
HAVING COUNT(ps.id) FILTER (WHERE ps.is_active = TRUE) > 0
ORDER BY r.id
"""


MOVIES_SQL = """
SELECT
    m.id AS movie_id,
    m.title AS movie_title,
    m.duration_minutes,
    m.release_date,
    m.age_rating,
    m.status AS movie_status,
    COALESCE(STRING_AGG(DISTINCT g.slug, ',' ORDER BY g.slug), '') AS genre_slugs,
    ARRAY_AGG(DISTINCT mf.format ORDER BY mf.format) AS formats
FROM movies m
JOIN movie_formats mf ON mf.movie_id = m.id
LEFT JOIN movie_genres mg ON mg.movie_id = m.id
LEFT JOIN genres g ON g.id = mg.genre_id
WHERE m.status <> 'ARCHIVED'
  AND m.release_date <= %s
GROUP BY
    m.id, m.title, m.duration_minutes, m.release_date, m.age_rating, m.status
ORDER BY m.id
"""


SHOWTIMES_SQL = f"""
WITH active_capacity AS (
    SELECT
        ps.room_id,
        COUNT(*)::bigint AS active_seats
    FROM physical_seats ps
    WHERE ps.is_active = TRUE
    GROUP BY ps.room_id
),
movie_genre_labels AS (
    SELECT
        mg.movie_id,
        STRING_AGG(DISTINCT g.slug, ',' ORDER BY g.slug) AS genre_slugs
    FROM movie_genres mg
    JOIN genres g ON g.id = mg.genre_id
    GROUP BY mg.movie_id
)
SELECT
    s.id AS showtime_id,
    s.movie_id,
    m.title AS movie_title,
    m.duration_minutes,
    m.release_date,
    m.age_rating,
    COALESCE(mgl.genre_slugs, '') AS genre_slugs,
    s.room_id,
    r.name AS room_name,
    r.room_type,
    CASE r.room_type
        WHEN 'ROOM_3D' THEN '3D'
        WHEN 'ROOM_IMAX' THEN 'IMAX'
        ELSE '2D'
    END AS format,
    ac.active_seats,
    s.start_time AS start_time_utc,
    s.end_time AS end_time_utc,
    s.start_time AT TIME ZONE '{VIETNAM_ZONE}' AS start_time_local,
    s.end_time AT TIME ZONE '{VIETNAM_ZONE}' AS end_time_local,
    (s.start_time AT TIME ZONE '{VIETNAM_ZONE}')::date AS show_date,
    (s.start_time AT TIME ZONE '{VIETNAM_ZONE}')::time AS start_clock,
    s.base_price,
    s.status
FROM showtimes s
JOIN movies m ON m.id = s.movie_id
JOIN screening_rooms r ON r.id = s.room_id
JOIN active_capacity ac ON ac.room_id = s.room_id
LEFT JOIN movie_genre_labels mgl ON mgl.movie_id = s.movie_id
WHERE s.status <> 'CANCELLED'
  AND s.start_time >= (%s::timestamp AT TIME ZONE '{VIETNAM_ZONE}')
  AND s.start_time < (%s::timestamp AT TIME ZONE '{VIETNAM_ZONE}')
ORDER BY s.start_time, s.room_id, s.id
"""


BASE_PRICES_SQL = """
SELECT room_type, amount
FROM pricing_base_matrix
WHERE seat_type = 'STANDARD'
ORDER BY room_type
"""


HEATMAP_ROWS_SQL = f"""
WITH active_capacity AS (
    SELECT
        ps.room_id,
        COUNT(*)::bigint AS active_seats
    FROM physical_seats ps
    WHERE ps.is_active = TRUE
    GROUP BY ps.room_id
),
sold_tickets AS (
    SELECT
        t.showtime_id,
        COUNT(*)::bigint AS tickets_sold
    FROM tickets t
    JOIN booking_orders bo
      ON bo.id = t.booking_order_id
     AND bo.showtime_id = t.showtime_id
    WHERE bo.status = 'PAID'
      AND t.status IN ('ISSUED', 'CHECKED_IN')
    GROUP BY t.showtime_id
)
SELECT
    EXTRACT(ISODOW FROM (s.start_time AT TIME ZONE '{VIETNAM_ZONE}'))::int AS day_of_week,
    (s.start_time AT TIME ZONE '{VIETNAM_ZONE}')::time AS start_clock,
    ac.active_seats,
    COALESCE(st.tickets_sold, 0)::bigint AS tickets_sold,
    ROUND(
        COALESCE(st.tickets_sold, 0)::numeric / NULLIF(ac.active_seats, 0),
        6
    )::double precision AS occupancy
FROM showtimes s
JOIN active_capacity ac ON ac.room_id = s.room_id
LEFT JOIN sold_tickets st ON st.showtime_id = s.id
WHERE s.status <> 'CANCELLED'
  AND s.start_time < CURRENT_TIMESTAMP
  AND s.start_time >= CURRENT_TIMESTAMP - (%s * INTERVAL '1 day')
  AND ac.active_seats > 0
ORDER BY s.start_time
"""


def fetch_rooms(connection: Any) -> list[dict[str, Any]]:
    """Return active rooms with their number of active physical seats."""

    return _execute_read(connection, ROOMS_SQL)


def fetch_movies(
    connection: Any,
    week_start: date,
    week_end: date | None = None,
) -> list[dict[str, Any]]:
    """Return non-archived movies released by at least one day in the week."""

    last_day = week_end if week_end is not None else week_start + timedelta(days=6)
    if last_day < week_start:
        raise ValueError("week_end must not be before week_start")
    return _execute_read(connection, MOVIES_SQL, (last_day,))


def fetch_existing_showtimes(
    connection: Any,
    week_start: date,
    days: int = 7,
) -> list[dict[str, Any]]:
    """Return all non-cancelled showtimes starting in the requested local week."""

    if days < 1:
        raise ValueError("days must be positive")
    week_end_exclusive = week_start + timedelta(days=days)
    return _execute_read(connection, SHOWTIMES_SQL, (week_start, week_end_exclusive))


def fetch_history_before(
    connection: Any,
    week_start: date,
) -> list[dict[str, Any]]:
    """Run the training-row query, keeping only rows before the target Monday."""

    training_sql = TRAINING_ROWS_SQL.read_text(encoding="utf-8").rstrip().rstrip(";")
    query = f"""
SELECT *
FROM (
{training_sql}
) AS training_rows
WHERE show_date < %s
ORDER BY start_time_local, room_id, showtime_id
"""
    return _execute_read(connection, query, (week_start,))


def fetch_base_prices(connection: Any) -> dict[str, int]:
    """Return STANDARD prices by room type, with the FE-compatible fallback."""

    prices = {
        str(row["room_type"]): int(row["amount"])
        for row in _execute_read(connection, BASE_PRICES_SQL)
    }
    return {room_type: prices.get(room_type, DEFAULT_BASE_PRICE) for room_type in ROOM_TYPES}


def base_price_for(room_type: str, prices: dict[str, int]) -> int:
    """Resolve a room's STANDARD price while preserving the UC14 fallback."""

    return int(prices.get(room_type, DEFAULT_BASE_PRICE))


def fetch_heatmap(connection: Any, days: int) -> list[dict[str, Any]]:
    """Average recent occupancy by ISO weekday and UC17 time slot."""

    if days < 1:
        raise ValueError("days must be positive")

    buckets: dict[tuple[int, str], list[float]] = defaultdict(list)
    for row in _execute_read(connection, HEATMAP_ROWS_SQL, (days,)):
        try:
            slot = slot_for_clock(row["start_clock"])
        except ValueError:
            # UC17 has no feature bucket before 10:00; do not let an unrelated
            # early showtime make the complete heatmap endpoint fail.
            continue
        occupancy = row.get("occupancy")
        if occupancy is None:
            continue
        buckets[(int(row["day_of_week"]), slot)].append(float(occupancy))

    slot_order = {slot: index for index, slot in enumerate(TIME_SLOTS)}
    cells: list[dict[str, Any]] = []
    for (day_of_week, slot), values in sorted(
        buckets.items(), key=lambda item: (item[0][0], slot_order[item[0][1]])
    ):
        cells.append(
            {
                "day_of_week": day_of_week,
                "slot": slot,
                "avg_occupancy": round(sum(values) / len(values), 6),
                "samples": len(values),
            }
        )
    return cells


class OptimizationQueries:
    """Small connection-bound facade used by the future FastAPI service."""

    def __init__(self, connection: Any):
        self.connection = connection

    def fetch_rooms(self) -> list[dict[str, Any]]:
        return fetch_rooms(self.connection)

    def fetch_movies(
        self,
        week_start: date,
        week_end: date | None = None,
    ) -> list[dict[str, Any]]:
        return fetch_movies(self.connection, week_start, week_end)

    def fetch_existing_showtimes(
        self,
        week_start: date,
        days: int = 7,
    ) -> list[dict[str, Any]]:
        return fetch_existing_showtimes(self.connection, week_start, days)

    def fetch_history_before(self, week_start: date) -> list[dict[str, Any]]:
        return fetch_history_before(self.connection, week_start)

    def fetch_base_prices(self) -> dict[str, int]:
        return fetch_base_prices(self.connection)

    def fetch_heatmap(self, days: int) -> list[dict[str, Any]]:
        return fetch_heatmap(self.connection, days)


UC17Queries = OptimizationQueries


__all__ = [
    "DEFAULT_BASE_PRICE",
    "OptimizationQueries",
    "ROOM_TYPES",
    "UC17Queries",
    "VIETNAM_ZONE",
    "base_price_for",
    "database_connection",
    "fetch_base_prices",
    "fetch_existing_showtimes",
    "fetch_heatmap",
    "fetch_history_before",
    "fetch_movies",
    "fetch_rooms",
]
