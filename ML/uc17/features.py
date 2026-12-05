"""Feature contract shared by the UC17 notebook and golden-case export.

The functions in this module deliberately keep the feature names explicit and
deterministic.  The backend implementation can therefore mirror the exported
contract without depending on pandas at runtime.

The most important rule is the as-of cutoff: for a target row whose prediction
week starts on Monday ``week_start``, every lag statistic is computed from rows
whose local ``show_date`` is strictly before that Monday.  Rows from the target
week, including earlier days in that week, are never used.
"""

from __future__ import annotations

import math
import re
from datetime import date, datetime, time
from pathlib import Path
from typing import Iterable, Mapping, Sequence

import numpy as np
import pandas as pd

VIETNAM_ZONE = "Asia/Ho_Chi_Minh"
TIME_SLOTS: tuple[str, ...] = ("10:00", "14:00", "18:30", "21:30")
SLOT_CLOCKS: Mapping[str, time] = {
    "10:00": time(10, 0),
    "14:00": time(14, 0),
    "18:30": time(18, 30),
    "21:30": time(21, 30),
}

# These are the stable slugs from supabase/seeds/demo-data.sql.  Keeping the
# complete catalog here makes one-hot columns stable even if a training window
# does not contain every genre.
GENRE_SLUGS: tuple[str, ...] = (
    "hanh-dong",
    "khoa-hoc-vien-tuong",
    "hoat-hinh",
    "kinh-di",
    "tinh-cam",
    "hai-huoc",
    "tam-ly",
    "phieu-luu",
    "trinh-tham",
    "gia-dinh",
)
GENRE_FEATURE_COLUMNS: tuple[str, ...] = tuple(
    f"genre_{slug.replace('-', '_')}" for slug in GENRE_SLUGS
)

SPECIAL_DAY_COLUMNS = (
    "is_public_holiday",
    "is_school_break",
    "event_bonus",
    "special_codes",
)

SLOT_FEATURE_COLUMNS: tuple[str, ...] = tuple(
    f"slot_{slot.replace(':', '_')}" for slot in TIME_SLOTS
)
SLOT_INTERACTION_COLUMNS: tuple[str, ...] = tuple(
    f"{kind}_x_slot_{slot.replace(':', '_')}"
    for kind in ("weekend", "horror", "family", "romance", "t18")
    for slot in TIME_SLOTS
)

MODEL_FEATURE_COLUMNS: tuple[str, ...] = (
    *SLOT_FEATURE_COLUMNS,
    "is_weekend",
    *GENRE_FEATURE_COLUMNS,
    "is_horror",
    "is_family",
    "is_romance",
    "is_t18",
    "decay",
    "is_imax",
    "is_public_holiday",
    "is_school_break",
    "event_bonus",
    "school_break_x_family",
    *SLOT_INTERACTION_COLUMNS,
    "lag_value",
    "lag_has_movie_history",
    "lag_has_genre_history",
    "lag_has_slot_history",
    "lag_history_count",
)

REQUIRED_COLUMNS = {
    "movie_id",
    "genre_slugs",
    "age_rating",
    "format",
    "start_clock",
    "show_date",
}


def _is_missing(value: object) -> bool:
    if value is None or value is pd.NaT or value is pd.NA:
        return True
    try:
        result = pd.isna(value)
    except (TypeError, ValueError):
        return False
    return isinstance(result, (bool, np.bool_)) and bool(result)


def _as_date(value: object) -> date | None:
    if _is_missing(value):
        return None
    if isinstance(value, pd.Timestamp):
        return value.date()
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return pd.Timestamp(value).date()


def _as_clock(value: object) -> time | None:
    if _is_missing(value):
        return None
    if isinstance(value, pd.Timestamp):
        return value.time().replace(microsecond=0)
    if isinstance(value, datetime):
        return value.time().replace(microsecond=0)
    if isinstance(value, time):
        return value.replace(microsecond=0)

    text = str(value).strip()
    if "T" in text or " " in text:
        return pd.Timestamp(text).time().replace(microsecond=0)
    parts = text.split(":")
    if len(parts) < 2:
        raise ValueError(f"Invalid start_clock value: {value!r}")
    return time(int(parts[0]), int(parts[1]), int(parts[2]) if len(parts) > 2 else 0)


def slot_for_clock(value: object) -> str:
    """Return the greatest target slot not later than ``value``.

    This implements the UC17 rule that a shifted showtime such as 21:35 still
    uses the 21:30 feature bucket.  Times before 10:00 are rejected because
    they are outside the seed/model slot contract.
    """

    clock = _as_clock(value)
    if clock is None:
        raise ValueError("start_clock is required to assign a UC17 slot")
    eligible = [slot for slot in TIME_SLOTS if SLOT_CLOCKS[slot] <= clock]
    if not eligible:
        raise ValueError(f"start_clock {clock.isoformat()} is before the first UC17 slot")
    return eligible[-1]


def _slug_set(value: object) -> frozenset[str]:
    if _is_missing(value):
        return frozenset()
    if isinstance(value, (list, tuple, set, frozenset)):
        values: Iterable[object] = value
    else:
        values = re.split(r"[,;]", str(value))
    return frozenset(str(item).strip().lower() for item in values if str(item).strip())


def _monday(value: date) -> date:
    return value.fromordinal(value.toordinal() - value.weekday())


def _parse_slots(value: object) -> tuple[str, ...]:
    if _is_missing(value):
        return ()
    return tuple(
        slot_for_clock(item.strip())
        for item in str(value).split(";")
        if item.strip()
    )


def _normalise_special_days(frame: pd.DataFrame) -> pd.DataFrame:
    required = {"date_from", "date_to", "kind", "code", "genre_group", "slots", "bonus"}
    missing = required - set(frame.columns)
    if missing:
        raise ValueError(f"special_days is missing columns: {sorted(missing)}")

    result = frame.copy()
    result["date_from"] = result["date_from"].map(_as_date)
    result["date_to"] = result["date_to"].map(_as_date)
    result["kind"] = result["kind"].fillna("").astype(str).str.upper()
    result["code"] = result["code"].fillna("").astype(str)
    result["genre_group"] = result["genre_group"].fillna("").astype(str).str.upper()
    result["slots"] = result["slots"].map(_parse_slots)
    result["bonus"] = pd.to_numeric(result["bonus"], errors="coerce").fillna(0.0)
    return result


def load_special_days(path: str | Path | None = None) -> pd.DataFrame:
    """Load the calendar contract mirrored from ``special_days.csv``."""

    calendar_path = (
        Path(path)
        if path is not None
        else Path(__file__).resolve().parents[1] / "calendar" / "special_days.csv"
    )
    return _normalise_special_days(pd.read_csv(calendar_path, encoding="utf-8-sig"))


def _event_matches(group: str, flags: Mapping[str, int]) -> bool:
    return (
        (group == "FAMILY" and flags["is_family"] == 1)
        or (group == "HORROR" and flags["is_horror"] == 1)
        or (group == "ROMANCE" and flags["is_romance"] == 1)
    )


def _calendar_values(
    show_date: date | None,
    slot: str,
    flags: Mapping[str, int],
    calendar: pd.DataFrame,
) -> dict[str, object]:
    if show_date is None:
        return {"is_public_holiday": 0.0, "is_school_break": 0.0, "event_bonus": 0.0, "special_codes": ""}

    matches = calendar[
        calendar["date_from"].map(lambda value: value is not None and value <= show_date)
        & calendar["date_to"].map(lambda value: value is not None and show_date <= value)
    ]
    public_holiday = float((matches["kind"] == "PUBLIC_HOLIDAY").any())
    school_break = float((matches["kind"] == "SCHOOL_BREAK").any())
    event_bonus = 0.0
    for row in matches.itertuples(index=False):
        if row.kind == "EVENT" and slot in row.slots and _event_matches(row.genre_group, flags):
            event_bonus += float(row.bonus)
    codes = ";".join(str(code) for code in matches["code"].tolist() if code)
    return {
        "is_public_holiday": public_holiday,
        "is_school_break": school_break,
        "event_bonus": event_bonus,
        "special_codes": codes,
    }


def _prior_group_stats(
    frame: pd.DataFrame,
    keys: Sequence[str],
    eligible: pd.Series,
) -> tuple[pd.Series, pd.Series]:
    """Compute grouped occupancy means strictly before each row's Monday.

    The loop is over unique Mondays rather than rows.  This keeps the code
    straightforward while making the leakage boundary explicit and inexpensive
    for the 120-day history used by this project.
    """

    means = pd.Series(np.nan, index=frame.index, dtype="float64")
    counts = pd.Series(0, index=frame.index, dtype="int64")
    valid_dates = frame["show_date"].map(lambda value: value is not None)
    cutoffs = sorted(
        {
            value
            for value in frame["week_start"].tolist()
            if value is not None
        }
    )

    for cutoff in cutoffs:
        query_indices = frame.index[frame["week_start"] == cutoff]
        if len(query_indices) == 0:
            continue
        history_mask = eligible & valid_dates & frame["show_date"].map(
            lambda value: value < cutoff if value is not None else False
        )
        history = frame.loc[history_mask, [*keys, "occupancy"]]
        if history.empty:
            continue
        grouped = history.groupby(list(keys), dropna=False)["occupancy"].agg(["mean", "count"])
        lookup: dict[tuple[object, ...], tuple[float, int]] = {}
        for key, row in grouped.iterrows():
            normalised_key = key if isinstance(key, tuple) else (key,)
            lookup[normalised_key] = (float(row["mean"]), int(row["count"]))

        for index in query_indices:
            values = tuple(frame.at[index, key] for key in keys)
            if any(_is_missing(value) for value in values):
                continue
            statistic = lookup.get(values)
            if statistic is not None:
                means.at[index], counts.at[index] = statistic

    return means, counts


def _prior_global_stats(frame: pd.DataFrame, eligible: pd.Series) -> tuple[pd.Series, pd.Series]:
    means = pd.Series(np.nan, index=frame.index, dtype="float64")
    counts = pd.Series(0, index=frame.index, dtype="int64")
    valid_dates = frame["show_date"].map(lambda value: value is not None)
    cutoffs = sorted({value for value in frame["week_start"].tolist() if value is not None})
    for cutoff in cutoffs:
        query_indices = frame.index[frame["week_start"] == cutoff]
        history_mask = eligible & valid_dates & frame["show_date"].map(
            lambda value: value < cutoff if value is not None else False
        )
        history = frame.loc[history_mask, "occupancy"]
        if history.empty:
            continue
        means.loc[query_indices] = float(history.mean())
        counts.loc[query_indices] = int(history.count())
    return means, counts


def _add_lag_features(frame: pd.DataFrame) -> None:
    valid_target = frame["occupancy"].notna()
    movie_mean, movie_count = _prior_group_stats(frame, ("movie_id", "slot"), valid_target)
    slot_mean, slot_count = _prior_group_stats(frame, ("slot",), valid_target)
    global_mean, global_count = _prior_global_stats(frame, valid_target)

    frame["lag_movie_slot_mean"] = movie_mean
    frame["lag_movie_slot_count"] = movie_count
    frame["lag_slot_mean"] = slot_mean
    frame["lag_slot_count"] = slot_count
    frame["lag_global_mean"] = global_mean
    frame["lag_global_count"] = global_count

    genre_means: list[pd.Series] = []
    genre_counts: list[pd.Series] = []
    for flag in ("is_family", "is_horror", "is_romance"):
        mean, count = _prior_group_stats(
            frame,
            ("slot",),
            valid_target & frame[flag].eq(1),
        )
        frame[f"lag_{flag}_slot_mean"] = mean
        frame[f"lag_{flag}_slot_count"] = count
        genre_means.append(mean)
        genre_counts.append(count)

    frame["lag_genre_slot_mean"] = pd.concat(genre_means, axis=1).mean(axis=1, skipna=True)
    frame["lag_genre_slot_count"] = pd.concat(
        [count.where(count > 0, 0) for count in genre_counts], axis=1
    ).sum(axis=1).astype("int64")

    lag_value: list[float] = []
    lag_source: list[str] = []
    lag_count: list[int] = []
    for index in frame.index:
        if frame.at[index, "lag_movie_slot_count"] > 0:
            lag_value.append(float(frame.at[index, "lag_movie_slot_mean"]))
            lag_source.append("movie_slot")
            lag_count.append(int(frame.at[index, "lag_movie_slot_count"]))
        elif frame.at[index, "lag_genre_slot_count"] > 0:
            lag_value.append(float(frame.at[index, "lag_genre_slot_mean"]))
            lag_source.append("genre_slot")
            lag_count.append(int(frame.at[index, "lag_genre_slot_count"]))
        elif frame.at[index, "lag_slot_count"] > 0:
            lag_value.append(float(frame.at[index, "lag_slot_mean"]))
            lag_source.append("slot")
            lag_count.append(int(frame.at[index, "lag_slot_count"]))
        elif frame.at[index, "lag_global_count"] > 0:
            lag_value.append(float(frame.at[index, "lag_global_mean"]))
            lag_source.append("global")
            lag_count.append(int(frame.at[index, "lag_global_count"]))
        else:
            # There is no prior observation in the first history week.  Zero is
            # a neutral model input; the intercept remains responsible for the
            # prediction, and lag_source makes the fallback auditable.
            lag_value.append(0.0)
            lag_source.append("none")
            lag_count.append(0)

    frame["lag_value"] = lag_value
    frame["lag_source"] = lag_source
    frame["lag_history_count"] = lag_count
    frame["lag_has_movie_history"] = (frame["lag_movie_slot_count"] > 0).astype(float)
    frame["lag_has_genre_history"] = (frame["lag_genre_slot_count"] > 0).astype(float)
    frame["lag_has_slot_history"] = (frame["lag_slot_count"] > 0).astype(float)
    frame["lag_as_of"] = frame["week_start"]


def _prepare_frame(rows: pd.DataFrame) -> pd.DataFrame:
    if not isinstance(rows, pd.DataFrame):
        raise TypeError("rows must be a pandas.DataFrame")
    missing = REQUIRED_COLUMNS - set(rows.columns)
    if missing:
        raise ValueError(f"rows is missing columns: {sorted(missing)}")

    frame = rows.copy().reset_index(drop=True)
    frame["show_date"] = frame["show_date"].map(_as_date)
    if "week_start" in frame:
        frame["week_start"] = frame["week_start"].map(_as_date)
    else:
        frame["week_start"] = frame["show_date"].map(lambda value: _monday(value) if value else None)
    frame["start_clock"] = frame["start_clock"].map(_as_clock)
    frame["slot"] = frame["start_clock"].map(slot_for_clock)
    frame["genre_set"] = frame["genre_slugs"].map(_slug_set)
    frame["age_rating"] = frame["age_rating"].fillna("").astype(str).str.upper()
    frame["format"] = frame["format"].fillna("").astype(str).str.upper()

    if "release_date" in frame:
        frame["release_date"] = frame["release_date"].map(_as_date)
    if "days_since_release" not in frame:
        frame["days_since_release"] = [
            (day - release).days if day is not None and release is not None else np.nan
            for day, release in zip(frame["show_date"], frame.get("release_date", [None] * len(frame)))
        ]
    frame["days_since_release"] = pd.to_numeric(frame["days_since_release"], errors="coerce")
    if "occupancy" not in frame:
        frame["occupancy"] = np.nan
    frame["occupancy"] = pd.to_numeric(frame["occupancy"], errors="coerce")

    for slug, column in zip(GENRE_SLUGS, GENRE_FEATURE_COLUMNS):
        frame[column] = frame["genre_set"].map(lambda genres, value=slug: float(value in genres))
    frame["is_horror"] = frame["genre_set"].map(lambda genres: float("kinh-di" in genres))
    frame["is_family"] = frame["genre_set"].map(
        lambda genres: float(bool({"hoat-hinh", "gia-dinh"} & genres))
    )
    frame["is_romance"] = frame["genre_set"].map(lambda genres: float("tinh-cam" in genres))
    frame["is_t18"] = frame["age_rating"].eq("T18").astype(float)
    frame["is_imax"] = frame["format"].eq("IMAX").astype(float)
    frame["weekday_iso"] = frame["show_date"].map(lambda value: value.isoweekday() if value else np.nan)
    frame["is_weekend"] = frame["weekday_iso"].isin((5, 6, 7)).astype(float)

    days = frame["days_since_release"].fillna(0).clip(lower=0)
    frame["decay"] = np.exp(-days / 21.0)
    return frame


def build_features(
    rows: pd.DataFrame,
    special_days: pd.DataFrame | str | Path | None = None,
) -> pd.DataFrame:
    """Build deterministic UC17 model features for training or prediction.

    ``rows`` may contain historical targets (``occupancy``) and/or future
    candidate rows with a missing target.  Future candidate rows are allowed to
    share the frame with training rows: the strict Monday cutoff still prevents
    them from entering any lag statistic.
    """

    frame = _prepare_frame(rows)
    if special_days is None:
        calendar = load_special_days()
    elif isinstance(special_days, (str, Path)):
        calendar = load_special_days(special_days)
    else:
        calendar = _normalise_special_days(special_days)

    calendar_rows = [
        _calendar_values(
            row.show_date,
            row.slot,
            {
                "is_family": int(row.is_family),
                "is_horror": int(row.is_horror),
                "is_romance": int(row.is_romance),
            },
            calendar,
        )
        for row in frame.itertuples(index=False)
    ]
    frame = pd.concat([frame, pd.DataFrame(calendar_rows, index=frame.index)], axis=1)
    frame["school_break_x_family"] = frame["is_school_break"] * frame["is_family"]
    for slot, column in zip(TIME_SLOTS, SLOT_FEATURE_COLUMNS):
        frame[column] = frame["slot"].eq(slot).astype(float)
    for kind in ("weekend", "horror", "family", "romance", "t18"):
        base = "is_weekend" if kind == "weekend" else f"is_{kind}"
        for slot, column in zip(TIME_SLOTS, SLOT_FEATURE_COLUMNS):
            frame[f"{kind}_x_{column}"] = frame[base] * frame[column]

    _add_lag_features(frame)
    return frame


__all__ = [
    "GENRE_FEATURE_COLUMNS",
    "MODEL_FEATURE_COLUMNS",
    "TIME_SLOTS",
    "build_features",
    "load_special_days",
    "slot_for_clock",
]
