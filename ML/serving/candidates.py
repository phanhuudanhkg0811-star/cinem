"""Build and score UC17 movie-room-day-slot candidates."""

from __future__ import annotations

from datetime import date, datetime, time, timedelta, timezone
from typing import Any, Mapping, Sequence
from zoneinfo import ZoneInfo

import pandas as pd

from ML.uc17.features import TIME_SLOTS, build_features, slot_for_clock

from .predictor import DemandPredictor
from .queries import DEFAULT_BASE_PRICE, base_price_for


VIETNAM_ZONE = ZoneInfo("Asia/Ho_Chi_Minh")
UTC = timezone.utc
SPECIAL_DAY_COLUMNS = (
    "date_from",
    "date_to",
    "kind",
    "code",
    "genre_group",
    "slots",
    "bonus",
)


def _as_date(value: Any) -> date:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return pd.Timestamp(value).date()


def _as_local_now(now: datetime | None) -> datetime:
    if now is None:
        return datetime.now(VIETNAM_ZONE)
    if now.tzinfo is None:
        return now.replace(tzinfo=VIETNAM_ZONE)
    return now.astimezone(VIETNAM_ZONE)


def _slot_time(slot: str) -> time:
    hour, minute = (int(part) for part in slot.split(":", 1))
    return time(hour, minute)


def _movie_formats(movie: Mapping[str, Any]) -> set[str]:
    formats = movie.get("formats", ())
    if isinstance(formats, str):
        formats = formats.split(",")
    return {str(value).strip().upper() for value in formats if str(value).strip()}


def _special_days_frame(predictor: DemandPredictor) -> pd.DataFrame:
    records = predictor.model.get("specialDays", [])
    if not isinstance(records, list):
        raise ValueError("model specialDays must be a list")
    frame = pd.DataFrame(records)
    for column in SPECIAL_DAY_COLUMNS:
        if column not in frame:
            frame[column] = None
    return frame


def _model_features(feature_row: Mapping[str, Any], predictor: DemandPredictor) -> dict[str, float]:
    values: dict[str, float] = {}
    for feature in predictor.feature_columns:
        value = feature_row.get(feature)
        if value is None and feature == "lag_value_tau":
            value = feature_row.get("lag_value")
        values[feature] = float(value)
    return values


def _candidate_row(
    movie: Mapping[str, Any],
    room: Mapping[str, Any],
    show_date: date,
    start_local: datetime,
    week_start: date,
    base_price: int,
) -> dict[str, Any]:
    start_clock = start_local.time().replace(microsecond=0)
    format_name = str(room["format"]).upper()
    return {
        "movie_id": int(movie["movie_id"]),
        "movie_title": str(movie.get("movie_title", "")),
        "duration_minutes": int(movie["duration_minutes"]),
        "release_date": _as_date(movie["release_date"]),
        "age_rating": str(movie.get("age_rating") or ""),
        "genre_slugs": str(movie.get("genre_slugs") or ""),
        "room_id": int(room["room_id"]),
        "room_name": str(room.get("room_name", "")),
        "room_type": str(room["room_type"]),
        "format": format_name,
        "active_seats": int(room["active_seats"]),
        "base_price": base_price,
        "show_date": show_date,
        "week_start": week_start,
        "start_clock": start_clock,
        "occupancy": float("nan"),
    }


def _public_candidate(
    row: Mapping[str, Any],
    feature_row: Mapping[str, Any],
    predictor: DemandPredictor,
    prediction: Mapping[str, Any],
    start_local: datetime,
    end_local: datetime,
) -> dict[str, Any]:
    predicted_occupancy = float(prediction["predictedOccupancy"])
    active_seats = int(row["active_seats"])
    base_price = int(row["base_price"])
    return {
        "movie_id": int(row["movie_id"]),
        "movie_title": row["movie_title"],
        "duration_minutes": int(row["duration_minutes"]),
        "release_date": row["release_date"],
        "age_rating": row["age_rating"],
        "genre_slugs": row["genre_slugs"],
        "room_id": int(row["room_id"]),
        "room_name": row["room_name"],
        "room_type": row["room_type"],
        "format": row["format"],
        "active_seats": active_seats,
        "base_price": base_price,
        "date": row["show_date"],
        "start_time": start_local.strftime("%H:%M"),
        "end_time": end_local.strftime("%H:%M"),
        "start_time_local": start_local,
        "end_time_local": end_local,
        "start_at": start_local.astimezone(UTC),
        "end_at": end_local.astimezone(UTC),
        "slot": slot_for_clock(start_local.time()),
        "predicted_occupancy": predicted_occupancy,
        "expected_revenue": int(round(predicted_occupancy * active_seats * base_price)),
        "top_factors": prediction["topFactors"],
        "has_movie_history": bool(feature_row.get("lag_has_movie_history", 0)),
        "lag_source": str(feature_row.get("lag_source", "none")),
        "model_features": _model_features(feature_row, predictor),
    }


def generate_candidates(
    week_start: date,
    rooms: Sequence[Mapping[str, Any]],
    movies: Sequence[Mapping[str, Any]],
    history_rows: Sequence[Mapping[str, Any]],
    predictor: DemandPredictor,
    base_prices: Mapping[str, int] | None = None,
    days: int = 7,
    now: datetime | None = None,
) -> list[dict[str, Any]]:
    """Generate valid candidates and score them with shared UC17 features.

    The raw history and candidate rows are concatenated before calling
    ``build_features``.  This keeps all lag statistics behind the target
    Monday cutoff and applies the model's embedded ``specialDays`` calendar.
    """

    if not predictor.ready:
        predictor._require_ready()
    if days < 1:
        raise ValueError("days must be positive")
    week_start = _as_date(week_start)
    prices = dict(base_prices or {})
    local_now = _as_local_now(now)
    current_week_start = local_now.date() - timedelta(days=local_now.weekday())
    is_current_week = week_start == current_week_start

    ordered_rooms = sorted(rooms, key=lambda room: int(room["room_id"]))
    ordered_movies = sorted(movies, key=lambda movie: int(movie["movie_id"]))
    raw_candidates: list[dict[str, Any]] = []
    candidate_starts: list[datetime] = []

    for day_offset in range(days):
        show_date = week_start + timedelta(days=day_offset)
        for room in ordered_rooms:
            room_format = str(room["format"]).upper()
            room_price = base_price_for(str(room["room_type"]), prices)
            for slot in TIME_SLOTS:
                start_local = datetime.combine(
                    show_date,
                    _slot_time(slot),
                    tzinfo=VIETNAM_ZONE,
                )
                if is_current_week and start_local <= local_now:
                    continue
                for movie in ordered_movies:
                    release_date = _as_date(movie["release_date"])
                    if release_date > show_date:
                        continue
                    if str(movie.get("movie_status", "")).upper() == "ARCHIVED":
                        continue
                    if room_format not in _movie_formats(movie):
                        continue
                    raw_candidates.append(
                        _candidate_row(
                            movie,
                            room,
                            show_date,
                            start_local,
                            week_start,
                            room_price if room_price else DEFAULT_BASE_PRICE,
                        )
                    )
                    candidate_starts.append(start_local)

    if not raw_candidates:
        return []

    combined_rows = [dict(row) for row in history_rows] + raw_candidates
    feature_frame = build_features(
        pd.DataFrame(combined_rows),
        special_days=_special_days_frame(predictor),
    )
    history_count = len(history_rows)
    scored: list[dict[str, Any]] = []
    for candidate_index, start_local in enumerate(candidate_starts, start=history_count):
        feature_row = feature_frame.iloc[candidate_index].to_dict()
        prediction = predictor.predict(feature_row)
        raw_row = raw_candidates[candidate_index - history_count]
        end_local = start_local + timedelta(minutes=int(raw_row["duration_minutes"]))
        scored.append(
            _public_candidate(
                raw_row,
                feature_row,
                predictor,
                prediction,
                start_local,
                end_local,
            )
        )
    return scored


generate_candidate_rows = generate_candidates


__all__ = ["generate_candidate_rows", "generate_candidates"]
