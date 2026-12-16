"""CP-SAT optimizer with a deterministic greedy fallback for UC17."""

from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, time, timedelta, timezone
import logging
import math
import os
from typing import Any, Mapping, Sequence
from zoneinfo import ZoneInfo

import pandas as pd

try:
    from ortools.sat.python import cp_model
except ImportError:  # pragma: no cover - production installs requirements-serve.txt
    cp_model = None

from ML.uc17.features import TIME_SLOTS, build_features, slot_for_clock

from .predictor import DemandPredictor


# Use Uvicorn's service log level and handlers for optimizer diagnostics.
logger = logging.getLogger(f"uvicorn.error.{__name__}")
VIETNAM_ZONE = ZoneInfo("Asia/Ho_Chi_Minh")
UTC = timezone.utc
BUFFER = timedelta(minutes=15)
OPENING = time(8, 0)
CLOSING = time(1, 0)
SPECIAL_DAY_COLUMNS = (
    "date_from",
    "date_to",
    "kind",
    "code",
    "genre_group",
    "slots",
    "bonus",
)
CP_SAT_ENABLED_ENV = "UC17_CP_SAT_ENABLED"
CP_SAT_TIME_LIMIT_ENV = "UC17_CP_SAT_TIME_LIMIT_SECONDS"
# Deprecated names from the earlier "global optimizer"; still read so that
# existing deployments keep working until they switch to the new names.
LEGACY_CP_SAT_ENV = {
    CP_SAT_ENABLED_ENV: "UC17_GLOBAL_OPTIMIZER_ENABLED",
    CP_SAT_TIME_LIMIT_ENV: "UC17_GLOBAL_SOLVER_TIME_LIMIT_SECONDS",
}


def _cp_sat_env(name: str, default: str) -> str:
    """Read a CP-SAT setting, falling back to its deprecated name."""

    value = os.getenv(name)
    if value is None:
        value = os.getenv(LEGACY_CP_SAT_ENV[name], default)
    return value


def _as_date(value: Any) -> date:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return pd.Timestamp(value).date()


def _as_local_datetime(value: Any) -> datetime:
    if isinstance(value, datetime):
        parsed = value
    else:
        text = str(value).replace("Z", "+00:00")
        parsed = datetime.fromisoformat(text)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=VIETNAM_ZONE)
    return parsed.astimezone(VIETNAM_ZONE)


def _now_local(now: datetime | None) -> datetime:
    if now is None:
        return datetime.now(VIETNAM_ZONE)
    if now.tzinfo is None:
        return now.replace(tzinfo=VIETNAM_ZONE)
    return now.astimezone(VIETNAM_ZONE)


def _slot_time(slot: str) -> time:
    hour, minute = (int(part) for part in slot.split(":", 1))
    return time(hour, minute)


def _ceil_five_minutes(value: datetime) -> datetime:
    value = value.replace(second=0, microsecond=0)
    rounded_minute = ((value.minute + 4) // 5) * 5
    if rounded_minute >= 60:
        return (value.replace(minute=0) + timedelta(hours=1)).replace(
            second=0, microsecond=0
        )
    return value.replace(minute=rounded_minute)


def _closing_datetime(show_date: date) -> datetime:
    return datetime.combine(
        show_date + timedelta(days=1), CLOSING, tzinfo=VIETNAM_ZONE
    )


def _slot_window(show_date: date, slot_index: int) -> tuple[datetime, datetime]:
    start = datetime.combine(
        show_date, _slot_time(TIME_SLOTS[slot_index]), tzinfo=VIETNAM_ZONE
    )
    if slot_index + 1 == len(TIME_SLOTS):
        return start, datetime.combine(
            show_date + timedelta(days=1), time.min, tzinfo=VIETNAM_ZONE
        )
    return start, datetime.combine(
        show_date, _slot_time(TIME_SLOTS[slot_index + 1]), tzinfo=VIETNAM_ZONE
    )


def _minutes_from_day_start(show_date: date, value: datetime) -> int:
    day_start = datetime.combine(show_date, time(0, 0), tzinfo=VIETNAM_ZONE)
    return int((value - day_start).total_seconds() // 60)


def _local_from_day_minutes(show_date: date, minutes: int) -> datetime:
    day_start = datetime.combine(show_date, time(0, 0), tzinfo=VIETNAM_ZONE)
    return day_start + timedelta(minutes=minutes)


def _iso_z(value: datetime) -> str:
    return value.astimezone(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")


def _value(item: Mapping[str, Any], *names: str, default: Any = None) -> Any:
    for name in names:
        if name in item and item[name] is not None:
            return item[name]
    return default


def _overlaps(
    start: datetime,
    end: datetime,
    other_start: datetime,
    other_end: datetime,
) -> bool:
    """Treat the 15-minute cleanup time after either showtime as occupied."""

    return start < other_end + BUFFER and other_start < end + BUFFER


def _normalise_existing(item: Mapping[str, Any]) -> dict[str, Any]:
    start_value = _value(item, "start_time_local", "startAt", "start_at")
    if start_value is None:
        show_date = _as_date(_value(item, "show_date", "date"))
        start_value = datetime.combine(
            show_date,
            _slot_time(str(_value(item, "start_time", default="00:00"))),
            tzinfo=VIETNAM_ZONE,
        )
    start_local = _as_local_datetime(start_value)

    end_value = _value(item, "end_time_local", "endAt", "end_at")
    if end_value is None:
        duration = int(_value(item, "duration_minutes", default=0))
        end_local = start_local + timedelta(minutes=duration)
    else:
        end_local = _as_local_datetime(end_value)

    return {
        "showtime_id": _value(item, "showtime_id", "showtimeId"),
        "movie_id": int(_value(item, "movie_id", "movieId")),
        "movie_title": str(_value(item, "movie_title", "movieTitle", default="")),
        "duration_minutes": int(
            _value(item, "duration_minutes", default=(end_local - start_local).seconds // 60)
        ),
        "release_date": _value(item, "release_date", default=start_local.date()),
        "age_rating": str(_value(item, "age_rating", default="")),
        "genre_slugs": str(_value(item, "genre_slugs", default="")),
        "room_id": int(_value(item, "room_id", "roomId")),
        "room_name": str(_value(item, "room_name", "roomName", default="")),
        "room_type": str(_value(item, "room_type", default="")),
        "format": str(_value(item, "format", default="2D")).upper(),
        "active_seats": int(_value(item, "active_seats", default=0)),
        "base_price": int(_value(item, "base_price", "basePrice", default=0)),
        "start_local": start_local,
        "end_local": end_local,
        "predicted_occupancy": _value(
            item,
            "predicted_occupancy",
            "predictedOccupancy",
            "occupancy",
        ),
        "top_factors": _value(item, "top_factors", "topFactors", default=[]),
    }


def _special_days_frame(predictor: DemandPredictor) -> pd.DataFrame:
    frame = pd.DataFrame(predictor.model.get("specialDays", []))
    for column in SPECIAL_DAY_COLUMNS:
        if column not in frame:
            frame[column] = None
    return frame


def _has_uc17_slot(clock: Any) -> bool:
    """UC17 has no feature bucket before 10:00; such showtimes stay unscored."""

    try:
        slot_for_clock(clock)
    except ValueError:
        return False
    return True


def _score_locked_items(
    existing: list[dict[str, Any]],
    history_rows: Sequence[Mapping[str, Any]] | None,
    predictor: DemandPredictor | None,
    week_start: date,
) -> None:
    """Fill missing locked predictions when the caller supplies model context."""

    missing = [
        item
        for item in existing
        if item["predicted_occupancy"] is None and _has_uc17_slot(item["start_local"].time())
    ]
    if not missing or predictor is None or history_rows is None or not predictor.ready:
        return

    raw_rows: list[dict[str, Any]] = []
    for item in missing:
        raw_rows.append(
            {
                "movie_id": item["movie_id"],
                "genre_slugs": item["genre_slugs"],
                "age_rating": item["age_rating"],
                "format": item["format"],
                "start_clock": item["start_local"].time(),
                "show_date": item["start_local"].date(),
                "week_start": week_start,
                "release_date": _as_date(item["release_date"]),
                "occupancy": float("nan"),
            }
        )

    frame = build_features(
        pd.DataFrame([dict(row) for row in history_rows] + raw_rows),
        special_days=_special_days_frame(predictor),
    )
    history_count = len(history_rows)
    for index, item in enumerate(missing, start=history_count):
        prediction = predictor.predict(frame.iloc[index].to_dict())
        item["predicted_occupancy"] = float(prediction["predictedOccupancy"])
        item["top_factors"] = prediction["topFactors"]


def _locked_item(item: Mapping[str, Any]) -> dict[str, Any]:
    predicted = float(item["predicted_occupancy"] or 0.0)
    expected_revenue = int(
        round(predicted * int(item["active_seats"]) * int(item["base_price"]))
    )
    return {
        "showtimeId": item["showtime_id"],
        "movieId": item["movie_id"],
        "movieTitle": item["movie_title"],
        "roomId": item["room_id"],
        "roomName": item["room_name"],
        "format": item["format"],
        "date": item["start_local"].date().isoformat(),
        "startTime": item["start_local"].strftime("%H:%M"),
        "startAt": _iso_z(item["start_local"]),
        "endAt": _iso_z(item["end_local"]),
        "basePrice": int(item["base_price"]),
        "predictedOccupancy": predicted,
        "expectedRevenue": expected_revenue,
        "topFactors": item["top_factors"],
        "locked": True,
    }


def _new_item(record: Mapping[str, Any]) -> dict[str, Any]:
    candidate = record["candidate"]
    start_local = record["start_local"]
    end_local = record["end_local"]
    return {
        "showtimeId": None,
        "movieId": int(candidate["movie_id"]),
        "movieTitle": candidate["movie_title"],
        "roomId": int(candidate["room_id"]),
        "roomName": candidate["room_name"],
        "format": candidate["format"],
        "date": start_local.date().isoformat(),
        "startTime": start_local.strftime("%H:%M"),
        "startAt": _iso_z(start_local),
        "endAt": _iso_z(end_local),
        "basePrice": int(candidate["base_price"]),
        "predictedOccupancy": float(candidate["predicted_occupancy"]),
        "expectedRevenue": int(candidate["expected_revenue"]),
        "topFactors": candidate.get("top_factors", []),
        "locked": False,
    }


def _candidate_key(candidate: Mapping[str, Any]) -> tuple[date, int, str]:
    candidate_date = _as_date(candidate.get("date", candidate.get("show_date")))
    room_id = int(candidate["room_id"])
    slot = str(candidate.get("slot") or slot_for_clock(_as_local_datetime(candidate["start_time_local"]).time()))
    return candidate_date, room_id, slot


def _normalise_candidate(candidate: Mapping[str, Any]) -> dict[str, Any]:
    result = dict(candidate)
    result["movie_id"] = int(candidate["movie_id"])
    result["room_id"] = int(candidate["room_id"])
    result["date"] = _as_date(candidate.get("date", candidate.get("show_date")))
    result["format"] = str(candidate.get("format", "")).upper()
    result["release_date"] = _as_date(candidate["release_date"])
    result["duration_minutes"] = int(candidate["duration_minutes"])
    result["predicted_occupancy"] = float(candidate["predicted_occupancy"])
    result["expected_revenue"] = int(candidate["expected_revenue"])
    result["slot"] = str(candidate.get("slot") or slot_for_clock(candidate["start_time_local"].time()))
    return result


def _block_conflict(
    start: datetime,
    end: datetime,
    room_id: int,
    fixed_blocks: Sequence[Mapping[str, Any]],
    new_records: Sequence[Mapping[str, Any]],
    excluded: Mapping[str, Any] | None = None,
) -> bool:
    for block in fixed_blocks:
        if _overlaps(start, end, block["start_local"], block["end_local"]):
            return True
    for record in new_records:
        if record is excluded:
            continue
        if int(record["candidate"]["room_id"]) != room_id:
            continue
        if _overlaps(start, end, record["start_local"], record["end_local"]):
            return True
    return False


def _fits_candidate(
    candidate: Mapping[str, Any],
    start: datetime,
    fixed_blocks: Sequence[Mapping[str, Any]],
    new_records: Sequence[Mapping[str, Any]],
    excluded: Mapping[str, Any] | None = None,
) -> tuple[bool, datetime]:
    end = start + timedelta(minutes=int(candidate["duration_minutes"]))
    if end + BUFFER > _closing_datetime(start.date()):
        return False, end
    if _block_conflict(
        start,
        end,
        int(candidate["room_id"]),
        fixed_blocks,
        new_records,
        excluded,
    ):
        return False, end
    return True, end


def _room_ids(rooms: Sequence[Mapping[str, Any]], candidates: Sequence[Mapping[str, Any]]) -> list[int]:
    values = {int(room["room_id"]) for room in rooms}
    values.update(int(candidate["room_id"]) for candidate in candidates)
    return sorted(values)


def _build_candidate_index(
    candidates: Sequence[Mapping[str, Any]],
) -> tuple[
    dict[tuple[date, int, str], list[dict[str, Any]]],
    dict[date, set[int]],
    dict[int, str],
]:
    by_position: dict[tuple[date, int, str], list[dict[str, Any]]] = defaultdict(list)
    valid_movies: dict[date, set[int]] = defaultdict(set)
    titles: dict[int, str] = {}
    for raw_candidate in candidates:
        candidate = _normalise_candidate(raw_candidate)
        by_position[_candidate_key(candidate)].append(candidate)
        valid_movies[candidate["date"]].add(candidate["movie_id"])
        titles[candidate["movie_id"]] = str(candidate.get("movie_title", ""))
    for pool in by_position.values():
        pool.sort(key=lambda item: (-item["expected_revenue"], item["movie_id"]))
    return by_position, valid_movies, titles


def _fixed_by_room_day(
    existing: Sequence[Mapping[str, Any]],
) -> dict[tuple[date, int], list[dict[str, Any]]]:
    result: dict[tuple[date, int], list[dict[str, Any]]] = defaultdict(list)
    for item in existing:
        result[(item["start_local"].date(), item["room_id"])].append(
            {
                "start_local": item["start_local"],
                "end_local": item["end_local"],
                "movie_id": item["movie_id"],
            }
        )
    for blocks in result.values():
        blocks.sort(key=lambda block: block["start_local"])
    return result


def _make_new_record(
    candidate: Mapping[str, Any],
    start_local: datetime,
    end_local: datetime,
    position_key: tuple[date, int, str],
) -> dict[str, Any]:
    return {
        "candidate": candidate,
        "start_local": start_local,
        "end_local": end_local,
        "position_key": position_key,
    }


def _iter_room_positions(
    show_date: date,
    room_id: int,
    fixed_blocks: Sequence[Mapping[str, Any]],
    choose,
    now: datetime,
    current_week: bool,
) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    previous_end: datetime | None = None

    for slot_index, slot in enumerate(TIME_SLOTS):
        target, slot_end = _slot_window(show_date, slot_index)
        previous_fixed_end = [
            block["end_local"]
            for block in fixed_blocks
            if block["start_local"] <= target
        ]
        marker_end = max(previous_fixed_end, default=None)
        if previous_end is not None and (marker_end is None or previous_end > marker_end):
            marker_end = previous_end

        start = target if marker_end is None else max(target, marker_end + BUFFER)
        start = max(
            start,
            datetime.combine(show_date, OPENING, tzinfo=VIETNAM_ZONE),
        )
        start = _ceil_five_minutes(start)
        if start >= slot_end:
            continue
        if current_week and start <= now:
            continue

        position_key = (show_date, room_id, slot)
        record = choose(position_key, start, fixed_blocks, records)
        if record is None:
            continue
        records.append(record)
        previous_end = record["end_local"]
    return records


def _schedule_greedy_day(
    show_date: date,
    room_ids: Sequence[int],
    candidate_index: Mapping[tuple[date, int, str], list[dict[str, Any]]],
    existing_counts: Mapping[tuple[date, int], int],
    fixed_by_room_day: Mapping[tuple[date, int], list[dict[str, Any]]],
    now: datetime,
    current_week: bool,
    cap: int | None,
) -> list[dict[str, Any]]:
    """Build one day's greedy records under an optional per-movie cap."""
    day_records: list[dict[str, Any]] = []

    for room_id in room_ids:
        fixed_blocks = fixed_by_room_day.get((show_date, room_id), [])

        def choose(position_key, start, blocks, room_records):
            pool = candidate_index.get(position_key, [])
            counts = dict(existing_counts)
            for record in day_records:
                movie_id = record["candidate"]["movie_id"]
                counts[(show_date, movie_id)] = counts.get((show_date, movie_id), 0) + 1
            for record in room_records:
                movie_id = record["candidate"]["movie_id"]
                counts[(show_date, movie_id)] = counts.get((show_date, movie_id), 0) + 1

            for candidate in pool:
                if (
                    cap is not None
                    and counts.get((show_date, candidate["movie_id"]), 0) >= cap
                ):
                    continue
                fits, end = _fits_candidate(candidate, start, blocks, room_records)
                if fits:
                    return _make_new_record(candidate, start, end, position_key)
            return None

        day_records.extend(
            _iter_room_positions(
                show_date, room_id, fixed_blocks, choose, now, current_week
            )
        )

    return day_records


def _greedy_schedule(
    week_start: date,
    room_ids: Sequence[int],
    candidate_index: Mapping[tuple[date, int, str], list[dict[str, Any]]],
    valid_movies: Mapping[date, set[int]],
    existing: Sequence[Mapping[str, Any]],
    now: datetime,
    current_week: bool,
) -> list[dict[str, Any]]:
    fixed_by_room_day = _fixed_by_room_day(existing)
    existing_counts: dict[tuple[date, int], int] = defaultdict(int)
    for item in existing:
        existing_counts[(item["start_local"].date(), item["movie_id"])] += 1

    new_records: list[dict[str, Any]] = []
    days = [week_start + timedelta(days=index) for index in range(7)]

    for show_date in days:
        valid_ids = valid_movies.get(show_date, set())
        # The denominator is the actual number of showtimes for this day,
        # not every theoretical room/slot position. The final-state cap applies
        # even when only one movie is valid. Applying a cap can itself reduce
        # the number of records, so tighten it until the result is stable.
        cap: int | None = None
        while True:
            day_records = _schedule_greedy_day(
                show_date,
                room_ids,
                candidate_index,
                existing_counts,
                fixed_by_room_day,
                now,
                current_week,
                cap,
            )
            _repair_day(
                show_date,
                day_records,
                candidate_index,
                valid_ids,
                existing_counts,
                fixed_by_room_day,
            )

            existing_for_day = sum(
                1 for item in existing if item["start_local"].date() == show_date
            )
            next_cap = _final_state_cap(existing_for_day, len(day_records))
            if cap is not None and next_cap >= cap:
                break
            cap = next_cap

        new_records.extend(day_records)
    return new_records


def _final_state_cap(existing_count: int, generated_count: int) -> int:
    """Return the cap from the final number of showtimes for one day."""

    return max(1, math.floor(0.5 * (existing_count + generated_count)))


def _repair_day(
    show_date: date,
    day_records: list[dict[str, Any]],
    candidate_index: Mapping[tuple[date, int, str], list[dict[str, Any]]],
    valid_ids: set[int],
    existing_counts: Mapping[tuple[date, int], int],
    fixed_by_room_day: Mapping[tuple[date, int], list[dict[str, Any]]],
) -> None:
    counts: dict[int, int] = defaultdict(int)
    for (day, movie_id), count in existing_counts.items():
        if day == show_date:
            counts[movie_id] += count
    for record in day_records:
        counts[record["candidate"]["movie_id"]] += 1

    for movie_id in sorted(valid_ids):
        if counts.get(movie_id, 0) > 0:
            continue
        replacement_options: list[tuple[int, int, dict[str, Any], datetime]] = []
        for record_index, record in enumerate(day_records):
            current_movie_id = record["candidate"]["movie_id"]
            if counts.get(current_movie_id, 0) <= 1:
                continue
            position_key = record["position_key"]
            choices = [
                candidate
                for candidate in candidate_index.get(position_key, [])
                if candidate["movie_id"] == movie_id
            ]
            for candidate in choices:
                fixed_blocks = fixed_by_room_day.get(
                    (show_date, int(candidate["room_id"])), []
                )
                fits, end = _fits_candidate(
                    candidate,
                    record["start_local"],
                    fixed_blocks,
                    day_records,
                    excluded=record,
                )
                if fits:
                    replacement_options.append(
                        (
                            int(record["candidate"]["expected_revenue"]),
                            record_index,
                            candidate,
                            end,
                        )
                    )
        if not replacement_options:
            continue

        _, record_index, replacement, end = min(
            replacement_options,
            key=lambda option: (option[0], option[2]["movie_id"], option[1]),
        )
        record = day_records[record_index]
        old_movie_id = record["candidate"]["movie_id"]
        counts[old_movie_id] -= 1
        counts[movie_id] += 1
        record["candidate"] = replacement
        record["end_local"] = end


def _baseline_greedy_day(
    show_date: date,
    movie_ids: Sequence[int],
    candidate_index: Mapping[tuple[date, int, str], list[dict[str, Any]]],
    fixed_by_room_day: Mapping[tuple[date, int], list[dict[str, Any]]],
    existing_movie_counts: Mapping[tuple[date, int], int],
    reference_records: Sequence[Mapping[str, Any]],
    cap: int,
) -> list[dict[str, Any]]:
    """Return the legacy one-pass round-robin assignment as a last resort."""

    baseline_counts = dict(existing_movie_counts)
    baseline_by_room_day: dict[tuple[date, int], list[dict[str, Any]]] = defaultdict(list)
    baseline_records: list[dict[str, Any]] = []
    cursor = 0

    for reference in reference_records:
        position_key = reference["position_key"]
        room_id = int(reference["candidate"]["room_id"])
        fixed_blocks = fixed_by_room_day.get((show_date, room_id), [])
        room_records = baseline_by_room_day[(show_date, room_id)]
        pool = candidate_index.get(position_key, [])
        by_movie = {candidate["movie_id"]: candidate for candidate in pool}

        for offset in range(len(movie_ids)):
            movie_index = (cursor + offset) % len(movie_ids)
            movie_id = movie_ids[movie_index]
            candidate = by_movie.get(movie_id)
            if candidate is None:
                continue
            if baseline_counts.get((show_date, movie_id), 0) >= cap:
                continue
            fits, end = _fits_candidate(
                candidate,
                reference["start_local"],
                fixed_blocks,
                room_records,
            )
            if not fits:
                continue

            record = _make_new_record(
                candidate,
                reference["start_local"],
                end,
                position_key,
            )
            baseline_records.append(record)
            room_records.append(record)
            baseline_counts[(show_date, movie_id)] = (
                baseline_counts.get((show_date, movie_id), 0) + 1
            )
            cursor = (movie_index + 1) % len(movie_ids)
            break

    return baseline_records


def _baseline_day_schedule(
    show_date: date,
    candidate_index: Mapping[tuple[date, int, str], list[dict[str, Any]]],
    valid_movies: Mapping[date, set[int]],
    fixed_by_room_day: Mapping[tuple[date, int], list[dict[str, Any]]],
    existing_movie_counts: Mapping[tuple[date, int], int],
    existing_count: int,
    reference_records: Sequence[Mapping[str, Any]],
) -> list[dict[str, Any]]:
    """Assign every proposal position while preferring round-robin choices.

    A one-pass round-robin choice can be too long for the next position in the
    same room.  Backtracking keeps the baseline on the exact proposal slots
    and tries the next movie in round-robin order when that happens.
    """

    references = sorted(
        reference_records,
        key=lambda record: (
            record["start_local"],
            int(record["candidate"]["room_id"]),
            record["position_key"],
        ),
    )
    movie_ids = sorted(valid_movies.get(show_date, set()))
    if not references or not movie_ids:
        return []

    cap = _final_state_cap(existing_count, len(references))
    counts = {
        movie_id: existing_movie_counts.get((show_date, movie_id), 0)
        for movie_id in movie_ids
    }
    records_by_room_day: dict[tuple[date, int], list[dict[str, Any]]] = defaultdict(list)

    def search(index: int, cursor: int) -> list[dict[str, Any]] | None:
        if index == len(references):
            return []

        reference = references[index]
        position_key = reference["position_key"]
        room_id = int(reference["candidate"]["room_id"])
        fixed_blocks = fixed_by_room_day.get((show_date, room_id), [])
        room_records = records_by_room_day[(show_date, room_id)]
        pool = candidate_index.get(position_key, [])
        by_movie = {candidate["movie_id"]: candidate for candidate in pool}

        for offset in range(len(movie_ids)):
            movie_index = (cursor + offset) % len(movie_ids)
            movie_id = movie_ids[movie_index]
            candidate = by_movie.get(movie_id)
            if candidate is None or counts.get(movie_id, 0) >= cap:
                continue

            fits, end = _fits_candidate(
                candidate,
                reference["start_local"],
                fixed_blocks,
                room_records,
            )
            if not fits:
                continue

            record = _make_new_record(
                candidate,
                reference["start_local"],
                end,
                position_key,
            )
            room_records.append(record)
            counts[movie_id] = counts.get(movie_id, 0) + 1
            suffix = search(index + 1, (movie_index + 1) % len(movie_ids))
            if suffix is not None:
                return [record, *suffix]
            counts[movie_id] -= 1
            room_records.pop()

        return None

    assigned = search(0, 0)
    if assigned is not None:
        return assigned

    # This should only be reached when the candidate set itself is inconsistent
    # with the reference schedule. Preserve the old deterministic behavior while
    # allowing optimize_schedule to mark the comparison as non-comparable.
    return _baseline_greedy_day(
        show_date,
        movie_ids,
        candidate_index,
        fixed_by_room_day,
        existing_movie_counts,
        references,
        cap,
    )


def _baseline_schedule(
    candidate_index: Mapping[tuple[date, int, str], list[dict[str, Any]]],
    valid_movies: Mapping[date, set[int]],
    existing: Sequence[Mapping[str, Any]],
    reference_records: Sequence[Mapping[str, Any]],
) -> list[dict[str, Any]]:
    """Build a fair round-robin baseline on the proposal's feasible slots.

    The proposal determines which room/slot positions are actually available
    after release, format, operating-hours, conflict and cap constraints. The
    baseline may change only the movie assignment at those positions; it must
    not create a second, larger schedule for the comparison.
    """

    fixed_by_room_day = _fixed_by_room_day(existing)
    existing_count_by_day: dict[date, int] = defaultdict(int)
    existing_movie_counts: dict[tuple[date, int], int] = defaultdict(int)
    for item in existing:
        show_date = item["start_local"].date()
        existing_count_by_day[show_date] += 1
        existing_movie_counts[(show_date, item["movie_id"])] += 1

    references_by_day: dict[date, list[Mapping[str, Any]]] = defaultdict(list)
    for record in reference_records:
        references_by_day[record["start_local"].date()].append(record)

    baseline_records: list[dict[str, Any]] = []
    for show_date in sorted(references_by_day):
        baseline_records.extend(
            _baseline_day_schedule(
                show_date,
                candidate_index,
                valid_movies,
                fixed_by_room_day,
                existing_movie_counts,
                existing_count_by_day[show_date],
                references_by_day[show_date],
            )
        )
    return baseline_records


def _cp_sat_schedule_day(
    show_date: date,
    candidate_index: Mapping[tuple[date, int, str], list[dict[str, Any]]],
    existing: Sequence[Mapping[str, Any]],
) -> list[dict[str, Any]] | None:
    """Choose the number of slots and movie assignments for one day."""

    fixed_by_room_day = _fixed_by_room_day(existing)
    existing_day = [
        item for item in existing if item["start_local"].date() == show_date
    ]
    existing_movie_counts = defaultdict(int)
    for item in existing_day:
        existing_movie_counts[item["movie_id"]] += 1

    model = cp_model.CpModel()
    variables_by_position: dict[tuple[date, int, str], list[Any]] = defaultdict(list)
    variables_by_movie: dict[int, list[Any]] = defaultdict(list)
    variables_by_room: dict[
        int,
        list[Any],
    ] = defaultdict(list)
    rows: list[tuple[Any, Mapping[str, Any], tuple[date, int, str], Any]] = []

    opening_minutes = _minutes_from_day_start(
        show_date,
        datetime.combine(show_date, OPENING, tzinfo=VIETNAM_ZONE),
    )
    closing_minutes = _minutes_from_day_start(
        show_date, _closing_datetime(show_date)
    )
    buffer_minutes = int(BUFFER.total_seconds() // 60)

    for position_key, pool in sorted(candidate_index.items()):
        position_date, room_id, slot = position_key
        if position_date != show_date or slot not in TIME_SLOTS:
            continue
        anchor, slot_end = _slot_window(show_date, TIME_SLOTS.index(slot))
        anchor_minutes = _minutes_from_day_start(show_date, anchor)
        slot_last_minute = _minutes_from_day_start(show_date, slot_end) - 1
        first_start_tick = (max(opening_minutes, anchor_minutes) + 4) // 5
        for candidate in pool:
            occupied_minutes = int(candidate["duration_minutes"]) + buffer_minutes
            max_start = min(slot_last_minute, closing_minutes - occupied_minutes)
            last_start_tick = max_start // 5
            if last_start_tick < first_start_tick:
                continue

            chosen = model.NewBoolVar(
                f"position_{room_id}_{slot}_movie_{candidate['movie_id']}"
            )
            start_tick = model.NewIntVar(
                first_start_tick,
                last_start_tick,
                f"start_{room_id}_{slot}_movie_{candidate['movie_id']}",
            )
            start = 5 * start_tick
            interval = model.NewOptionalFixedSizeIntervalVar(
                start,
                occupied_minutes,
                chosen,
                f"interval_{room_id}_{slot}_movie_{candidate['movie_id']}",
            )
            rows.append((chosen, candidate, position_key, start))
            variables_by_position[position_key].append(chosen)
            variables_by_movie[int(candidate["movie_id"])].append(chosen)
            variables_by_room[room_id].append(interval)

    if not rows:
        return []
    for variables in variables_by_position.values():
        model.Add(sum(variables) <= 1)

    # The solver chooses the number of new showtimes. The final-state movie
    # cap is therefore modelled from the selected count instead of being
    # imported from the greedy scheduler.
    max_final_count = len(existing_day) + len(variables_by_position)
    final_count = model.NewIntVar(
        len(existing_day),
        max_final_count,
        f"final_showtimes_{show_date.isoformat()}",
    )
    model.Add(final_count == len(existing_day) + sum(row[0] for row in rows))
    max_cap = max(1, max_final_count // 2)
    daily_cap = model.NewIntVar(
        1,
        max_cap,
        f"daily_movie_cap_{show_date.isoformat()}",
    )
    model.AddAllowedAssignments(
        [final_count, daily_cap],
        [
            (total, _final_state_cap(len(existing_day), total - len(existing_day)))
            for total in range(len(existing_day), max_final_count + 1)
        ],
    )

    for room_id, intervals in variables_by_room.items():
        fixed_blocks = fixed_by_room_day.get((show_date, room_id), [])
        for block_index, block in enumerate(fixed_blocks):
            fixed_start = _minutes_from_day_start(show_date, block["start_local"])
            fixed_duration = _minutes_from_day_start(
                show_date, block["end_local"]
            ) - fixed_start
            intervals.append(
                model.NewIntervalVar(
                    fixed_start,
                    fixed_duration + buffer_minutes,
                    fixed_start + fixed_duration + buffer_minutes,
                    f"fixed_{room_id}_{block_index}",
                )
            )
        model.AddNoOverlap(intervals)

    coverage_variables: list[Any] = []
    existing_movie_ids = set(existing_movie_counts)
    for movie_id, variables in variables_by_movie.items():
        selected_count = model.NewIntVar(
            0,
            len(variables),
            f"selected_movie_{movie_id}_{show_date.isoformat()}",
        )
        model.Add(selected_count == sum(variables))
        # This is the available quota, which can exceed the number of candidates.
        remaining = model.NewIntVar(
            0,
            max_cap,
            f"remaining_movie_cap_{movie_id}_{show_date.isoformat()}",
        )
        existing_count = existing_movie_counts[movie_id]
        model.AddAllowedAssignments(
            [daily_cap, remaining],
            [
                (cap_value, max(0, cap_value - existing_count))
                for cap_value in range(1, max_cap + 1)
            ],
        )
        model.Add(selected_count <= remaining)
        if movie_id not in existing_movie_ids:
            covered = model.NewBoolVar(f"covered_movie_{movie_id}")
            for variable in variables:
                model.Add(variable <= covered)
            model.Add(covered <= sum(variables))
            coverage_variables.append(covered)

    # Revenue is primary. Coverage is only a tie-break, so a lower-revenue
    # movie is never forced into the schedule merely because it is uncovered.
    max_coverage = len(coverage_variables)
    max_tie = len(rows) * len(variables_by_position)
    coverage_weight = max_tie + 1
    revenue_weight = max_coverage * coverage_weight + max_tie + 1
    model.Maximize(
        sum(
            (
                int(candidate["expected_revenue"]) * revenue_weight
                + (
                    len(rows) - row_index
                    if int(candidate["expected_revenue"]) > 0
                    else 0
                )
            )
            * variable
            for row_index, (variable, candidate, _position_key, _start)
            in enumerate(rows)
        )
        + coverage_weight * sum(coverage_variables)
    )

    solver = cp_model.CpSolver()
    try:
        time_limit = float(_cp_sat_env(CP_SAT_TIME_LIMIT_ENV, "2.0"))
    except ValueError:
        time_limit = 2.0
    solver.parameters.max_time_in_seconds = max(0.1, time_limit)
    solver.parameters.num_search_workers = 1
    solver.parameters.random_seed = 0
    status = solver.Solve(model)
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        logger.warning(
            "UC17 falling back to Greedy: CP-SAT returned %s for %s",
            solver.StatusName(status), show_date,
        )
        return None
    log_result = logger.info if status == cp_model.FEASIBLE else logger.debug
    log_result(
        "UC17 CP-SAT returned %s for %s after %.3fs",
        solver.StatusName(status), show_date, solver.WallTime(),
    )

    selected_records: list[dict[str, Any]] = []
    for variable, candidate, position_key, start in rows:
        if solver.Value(variable):
            start_local = _local_from_day_minutes(show_date, solver.Value(start))
            selected_records.append(
                _make_new_record(
                    candidate,
                    start_local,
                    start_local + timedelta(minutes=int(candidate["duration_minutes"])),
                    position_key,
                )
            )

    selected_records.sort(
        key=lambda record: (
            record["start_local"],
            int(record["candidate"]["room_id"]),
            int(record["candidate"]["movie_id"]),
        )
    )
    return selected_records


def _cp_sat_schedule(
    candidate_index: Mapping[tuple[date, int, str], list[dict[str, Any]]],
    existing: Sequence[Mapping[str, Any]],
) -> list[dict[str, Any]] | None:
    """Solve slot count and movie selection without a greedy input."""

    if _cp_sat_env(CP_SAT_ENABLED_ENV, "true").lower() in {
        "0",
        "false",
        "no",
    }:
        logger.info("UC17 using Greedy: CP-SAT is disabled")
        return None
    if cp_model is None:
        logger.warning("UC17 falling back to Greedy: OR-Tools is unavailable")
        return None

    if not candidate_index:
        return []

    records: list[dict[str, Any]] = []
    try:
        show_dates = sorted({position_key[0] for position_key in candidate_index})
        for show_date in show_dates:
            solved = _cp_sat_schedule_day(
                show_date,
                candidate_index,
                existing,
            )
            if solved is None:
                return None
            records.extend(solved)
    except Exception:
        logger.exception("UC17 falling back to Greedy: CP-SAT failed")
        return None
    return records


def _warning_no_history(candidates: Sequence[Mapping[str, Any]]) -> list[str]:
    by_movie: dict[int, list[Mapping[str, Any]]] = defaultdict(list)
    for candidate in candidates:
        by_movie[int(candidate["movie_id"])].append(candidate)
    warnings = []
    for movie_id in sorted(by_movie):
        rows = by_movie[movie_id]
        if all(not bool(row.get("has_movie_history", False)) for row in rows):
            title = str(rows[0].get("movie_title", ""))
            warnings.append(
                f"Phim '{title}' chưa có lịch sử chiếu, dự báo theo thể loại."
            )
    return warnings


def _warning_uncovered_movies(
    week_start: date,
    valid_movies: Mapping[date, set[int]],
    titles: Mapping[int, str],
    existing: Sequence[Mapping[str, Any]],
    records: Sequence[Mapping[str, Any]],
) -> list[str]:
    covered = {(item["start_local"].date(), item["movie_id"]) for item in existing}
    covered.update(
        (record["start_local"].date(), record["candidate"]["movie_id"])
        for record in records
    )
    week_end = week_start + timedelta(days=7)
    return [
        f"Phim '{titles[movie_id]}' không xếp được suất ngày {show_date.strftime('%d/%m')}."
        for show_date, movie_ids in sorted(valid_movies.items())
        if week_start <= show_date < week_end
        for movie_id in sorted(movie_ids)
        if (show_date, movie_id) not in covered
    ]


def _sort_output(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(
        items,
        key=lambda item: (
            item["date"],
            int(item["roomId"]),
            item["startTime"],
            int(item["movieId"]),
        ),
    )


def _records_revenue(records: Sequence[Mapping[str, Any]]) -> int:
    return sum(int(record["candidate"]["expected_revenue"]) for record in records)


def _validate_new_records(
    week_start: date,
    records: Sequence[Mapping[str, Any]],
    existing: Sequence[Mapping[str, Any]],
    now: datetime,
) -> None:
    """Fail closed if a generated item cannot be sent to UC14."""

    week_end = week_start + timedelta(days=7)
    fixed_by_room_day = _fixed_by_room_day(existing)
    validated: list[Mapping[str, Any]] = []
    current_week = week_start == now.date() - timedelta(days=now.weekday())

    for record in sorted(
        records,
        key=lambda item: (
            item["start_local"],
            int(item["candidate"]["room_id"]),
            int(item["candidate"]["movie_id"]),
        ),
    ):
        candidate = record["candidate"]
        target_date = _as_date(candidate["date"])
        start_local = record["start_local"]
        end_local = record["end_local"]

        if not week_start <= target_date < week_end:
            raise RuntimeError("UC17 generated a showtime outside the target week.")
        if start_local.date() != target_date:
            raise RuntimeError("UC17 generated an overnight showtime candidate.")
        if start_local.time() < OPENING:
            raise RuntimeError("UC17 generated a showtime before the 08:00 opening time.")
        if (
            start_local.time() < _slot_time(TIME_SLOTS[0])
            or slot_for_clock(start_local.time()) != candidate["slot"]
        ):
            raise RuntimeError("UC17 generated a showtime outside its forecast slot.")
        if current_week and start_local <= now:
            raise RuntimeError("UC17 generated a showtime that has already started.")
        if candidate["release_date"] > target_date:
            raise RuntimeError("UC17 generated a showtime before the movie release date.")

        fits, expected_end = _fits_candidate(
            candidate,
            start_local,
            fixed_by_room_day.get((target_date, int(candidate["room_id"])), []),
            validated,
        )
        if not fits or expected_end != end_local:
            raise RuntimeError("UC17 generated a showtime that UC14 would reject.")
        validated.append(record)


def optimize_schedule(
    week_start: date,
    rooms: Sequence[Mapping[str, Any]],
    candidates: Sequence[Mapping[str, Any]],
    existing_showtimes: Sequence[Mapping[str, Any]],
    *,
    now: datetime | None = None,
    predictor: DemandPredictor | None = None,
    history_rows: Sequence[Mapping[str, Any]] | None = None,
) -> dict[str, Any]:
    """Return the best safe proposal selected by CP-SAT with greedy fallback.

    CP-SAT chooses both the number of new showtimes and their room/slot/movie
    assignments from all valid candidates. The deterministic greedy scheduler
    is only used when CP-SAT is disabled, unavailable, infeasible, or returns
    an invalid proposal. The round-robin baseline remains a safety comparator.
    """

    week_start = _as_date(week_start)
    local_now = _now_local(now)
    normalised_candidates = [_normalise_candidate(candidate) for candidate in candidates]
    existing = [
        _normalise_existing(item)
        for item in existing_showtimes
        if str(item.get("status", "")).upper() != "CANCELLED"
    ]
    week_end = week_start + timedelta(days=7)
    existing = [
        item
        for item in existing
        if week_start <= item["start_local"].date() < week_end
    ]
    _score_locked_items(existing, history_rows, predictor, week_start)

    current_week = week_start == local_now.date() - timedelta(days=local_now.weekday())
    room_statuses = {
        int(room["room_id"]): str(room.get("status", "ACTIVE")).upper()
        for room in rooms
    }
    normalised_candidates = [
        candidate
        for candidate in normalised_candidates
        if room_statuses.get(candidate["room_id"], "ACTIVE") == "ACTIVE"
    ]
    room_formats = {
        int(room["room_id"]): str(room.get("format", "")).upper()
        for room in rooms
    }
    normalised_candidates = [
        candidate
        for candidate in normalised_candidates
        if candidate["release_date"] <= candidate["date"]
        and (
            not room_formats.get(candidate["room_id"])
            or candidate["format"] == room_formats[candidate["room_id"]]
        )
    ]
    room_ids = _room_ids(rooms, normalised_candidates)
    candidate_index, valid_movies, titles = _build_candidate_index(normalised_candidates)
    cp_sat_records = _cp_sat_schedule(
        candidate_index,
        existing,
    )
    if cp_sat_records is not None:
        try:
            _validate_new_records(week_start, cp_sat_records, existing, local_now)
        except RuntimeError as error:
            logger.warning(
                "UC17 falling back to Greedy: CP-SAT proposal rejected: %s", error
            )
            cp_sat_records = None

    if cp_sat_records is None:
        selected_records = _greedy_schedule(
            week_start,
            room_ids,
            candidate_index,
            valid_movies,
            existing,
            local_now,
            current_week,
        )
        _validate_new_records(week_start, selected_records, existing, local_now)
    else:
        selected_records = cp_sat_records
    selected_revenue = _records_revenue(selected_records)
    baseline_records = _baseline_schedule(
        candidate_index,
        valid_movies,
        existing,
        selected_records,
    )
    baseline_revenue = _records_revenue(baseline_records)
    baseline_comparable = len(baseline_records) == len(selected_records)

    if baseline_comparable and baseline_revenue > selected_revenue:
        selected_records = baseline_records
        selected_revenue = baseline_revenue

    logger.info(
        "UC17 proposal for %s: scheduler=%s, new showtimes=%d, expected revenue=%d",
        week_start, "Greedy" if cp_sat_records is None else "CP-SAT",
        len(selected_records), selected_revenue,
    )
    locked_items = [_locked_item(item) for item in existing]
    selected_items = [_new_item(record) for record in selected_records]
    baseline_expected = baseline_revenue
    total_expected = selected_revenue
    uplift = (
        0.0
        if baseline_expected == 0
        else round((total_expected - baseline_expected) / baseline_expected * 100, 1)
    )

    warnings = _warning_uncovered_movies(
        week_start, valid_movies, titles, existing, selected_records
    )
    warnings.extend(_warning_no_history(normalised_candidates))
    model_version = predictor.model.get("modelVersion") if predictor is not None else None
    return {
        "weekStart": week_start.isoformat(),
        "modelVersion": model_version,
        "items": _sort_output(locked_items + selected_items),
        "totalExpectedRevenue": total_expected,
        "baselineExpectedRevenue": baseline_expected,
        "upliftPercent": uplift,
        "warnings": warnings,
        "explanation": None,
    }


class ScheduleOptimizer:
    """Connection-free facade for the future FastAPI application."""

    def optimize(
        self,
        week_start: date,
        rooms: Sequence[Mapping[str, Any]],
        candidates: Sequence[Mapping[str, Any]],
        existing_showtimes: Sequence[Mapping[str, Any]],
        **kwargs: Any,
    ) -> dict[str, Any]:
        return optimize_schedule(
            week_start,
            rooms,
            candidates,
            existing_showtimes,
            **kwargs,
        )


__all__ = ["ScheduleOptimizer", "optimize_schedule"]
