"""Whole-catalog movie answers for MOVIE_LIST questions.

Top-k retrieval only shows the model a handful of chunks, so questions such as
"phim nào đang chiếu?" or "phim nào hay nhất?" were answered from 2-4 movies.
This module filters and sorts *every* movie row instead, then hands the full
list to the model as one citable source.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, time as dtime, timedelta
import re
from typing import Any, Iterable
from zoneinfo import ZoneInfo

from .router import fold

MAX_LISTED_MOVIES = 30
DEFAULT_TOP_N = 5

STATUS_LABELS = {"NOW_SHOWING": "Đang chiếu", "COMING_SOON": "Sắp chiếu"}
KID_AGE_RATINGS = ("P", "K")

# Extra spellings for genre names stored in the database (matched unaccented).
GENRE_ALIASES = {
    "khoa hoc vien tuong": ("vien tuong", "sci-fi", "scifi"),
    "hai huoc": ("phim hai", "hai huoc", "comedy"),
    "tinh cam": ("lang man", "romance", "tinh yeu"),
    "kinh di": ("horror", "ma"),
    "hanh dong": ("action",),
    "hoat hinh": ("anime", "cartoon"),
    "trinh tham": ("pha an", "bi an"),
    "tam ly": ("drama",),
}

_UPCOMING = re.compile(r"(?<!\w)(?:sap chieu|sap ra mat|sap ra|sap toi|coming soon)(?!\w)")
_SHOWING = re.compile(r"(?<!\w)(?:dang chieu|hien tai|hien dang|tuan nay|dang co)(?!\w)")
_ALL = re.compile(r"(?<!\w)(?:tat ca|toan bo|het cac)(?!\w)")
_RECOMMEND = re.compile(
    r"(?<!\w)(?:goi y|de xuat|nen xem|phu hop|thich hop|recommend|xem gi|coi gi)(?!\w)"
)
_KIDS = re.compile(r"(?<!\w)(?:tre em|thieu nhi|con nho|cho be|em be)(?!\w)")
_BY_RATING = re.compile(
    r"(?<!\w)(?:hay nhat|cao nhat|danh gia cao|diem cao|top|noi bat|yeu thich|hot)(?!\w)"
)
_BY_NEWEST = re.compile(r"(?<!\w)(?:moi nhat|moi ra|vua ra)(?!\w)")
_BY_SHORTEST = re.compile(r"(?<!\w)ngan nhat(?!\w)")
_BY_LONGEST = re.compile(r"(?<!\w)dai nhat(?!\w)")
# "dưới/trên" are strict; "không quá/tối đa", "ít nhất/tối thiểu" include the bound.
_MAX_LENGTH = re.compile(
    r"(?<!\w)(duoi|it hon|ngan hon|khong qua|toi da|<)\s*(\d+(?:[.,]\d+)?)\s*(phut|tieng|gio|h)(?!\w)"
)
_MIN_LENGTH = re.compile(
    r"(?<!\w)(tren|hon|dai hon|it nhat|toi thieu|>)\s*(\d+(?:[.,]\d+)?)\s*(phut|tieng|gio|h)(?!\w)"
)
_INCLUSIVE = {"khong qua", "toi da", "it nhat", "toi thieu"}
_TOP_N = re.compile(r"(?<!\w)(?:top\s*(\d{1,2})|(\d{1,2})\s*phim)(?!\w)")


@dataclass(frozen=True)
class CatalogQuery:
    statuses: tuple[str, ...]
    genres: tuple[str, ...] = ()
    kids: bool = False
    max_minutes: int | None = None
    min_minutes: int | None = None
    sort: str | None = None
    limit: int | None = None
    recommend: bool = False


def _minutes(amount: str, unit: str) -> int:
    value = float(amount.replace(",", "."))
    return round(value * 60) if unit in {"tieng", "gio", "h"} else round(value)


def _bound(match: re.Match[str] | None, strict_step: int) -> int | None:
    if not match:
        return None
    word, amount, unit = match.groups()
    minutes = _minutes(amount, unit)
    return minutes if word in _INCLUSIVE else minutes + strict_step


def _genre_keys(name: str) -> tuple[str, ...]:
    key = fold(name)
    return (key, *GENRE_ALIASES.get(key, ()))


def parse_catalog_query(question: str, genre_names: Iterable[str] = ()) -> CatalogQuery:
    text = fold(" ".join(question.split()))
    recommend = bool(_RECOMMEND.search(text))
    if _ALL.search(text):
        statuses: tuple[str, ...] = ("NOW_SHOWING", "COMING_SOON")
    elif _UPCOMING.search(text):
        statuses = ("COMING_SOON",)
    elif _SHOWING.search(text) or recommend or _BY_RATING.search(text):
        # Recommendations and "best" lists are only useful for movies on screen.
        statuses = ("NOW_SHOWING",)
    else:
        statuses = ("NOW_SHOWING", "COMING_SOON")

    genres = tuple(
        name for name in dict.fromkeys(genre_names)
        if any(re.search(rf"(?<!\w){re.escape(key)}(?!\w)", text) for key in _genre_keys(name))
    )

    sort = None
    if _BY_RATING.search(text):
        sort = "rating"
    elif _BY_NEWEST.search(text):
        sort = "newest"
    elif _BY_SHORTEST.search(text):
        sort = "shortest"
    elif _BY_LONGEST.search(text):
        sort = "longest"

    max_match, min_match = _MAX_LENGTH.search(text), _MIN_LENGTH.search(text)
    limit = None
    top = _TOP_N.search(text)
    if top:
        limit = int(top.group(1) or top.group(2))
    elif sort == "rating":
        limit = DEFAULT_TOP_N
    return CatalogQuery(
        statuses=statuses,
        genres=genres,
        kids=bool(_KIDS.search(text)),
        max_minutes=_bound(max_match, -1),
        min_minutes=_bound(min_match, +1),
        sort=sort,
        limit=limit,
        recommend=recommend,
    )


def select_movies(rows: Iterable[dict[str, Any]], query: CatalogQuery) -> list[dict[str, Any]]:
    selected = []
    for row in rows:
        if row.get("status") not in query.statuses:
            continue
        if query.genres and not set(query.genres) & set(row.get("genres") or ()):
            continue
        if query.kids and row.get("age_rating") not in KID_AGE_RATINGS:
            continue
        minutes = row.get("duration_minutes")
        if query.max_minutes is not None and (minutes is None or minutes > query.max_minutes):
            continue
        if query.min_minutes is not None and (minutes is None or minutes < query.min_minutes):
            continue
        selected.append(row)

    if query.sort == "rating":
        # Movies without reviews go last instead of ranking as 0/5.
        selected.sort(key=lambda r: (-((r.get("review_count") or 0) > 0),
                                     -float(r.get("rating_average") or 0),
                                     -(r.get("review_count") or 0), r.get("title") or ""))
    elif query.sort == "newest":
        selected.sort(key=lambda r: str(r.get("release_date") or ""), reverse=True)
    elif query.sort == "shortest":
        selected.sort(key=lambda r: r.get("duration_minutes") or 10**6)
    elif query.sort == "longest":
        selected.sort(key=lambda r: -(r.get("duration_minutes") or 0))
    else:
        selected.sort(key=lambda r: (r.get("status") != "NOW_SHOWING", r.get("title") or ""))
    return selected[: min(query.limit or MAX_LISTED_MOVIES, MAX_LISTED_MOVIES)]


def _describe_filters(query: CatalogQuery) -> str:
    parts = [" và ".join(STATUS_LABELS[s].lower() for s in query.statuses)]
    if query.genres:
        parts.append("thể loại " + ", ".join(query.genres))
    if query.kids:
        parts.append("phù hợp trẻ em (P, K)")
    if query.max_minutes is not None:
        parts.append(f"tối đa {query.max_minutes} phút")
    if query.min_minutes is not None:
        parts.append(f"ít nhất {query.min_minutes} phút")
    order = {"rating": "xếp theo điểm đánh giá", "newest": "mới nhất trước",
             "shortest": "ngắn nhất trước", "longest": "dài nhất trước"}.get(query.sort or "")
    if order:
        parts.append(order)
    return "; ".join(parts)


def _movie_line(row: dict[str, Any]) -> str:
    rating = (f"{float(row['rating_average']):.2f}/5 ({row['review_count']} đánh giá)"
              if row.get("review_count") else "chưa có đánh giá")
    genres = ", ".join(row.get("genres") or ()) or "chưa phân loại"
    return (f"- {row['title']} | {STATUS_LABELS.get(row.get('status'), row.get('status'))} | "
            f"Thể loại: {genres} | {row.get('duration_minutes') or '?'} phút | "
            f"Độ tuổi: {row.get('age_rating') or '?'} | Điểm: {rating}")


def build_catalog_source(question: str, rows: list[dict[str, Any]]) -> tuple[dict[str, Any], str]:
    """Return (source, fallback answer) for a MOVIE_LIST question."""

    genre_names = sorted({genre for row in rows for genre in (row.get("genres") or ())})
    query = parse_catalog_query(question, genre_names)
    movies = select_movies(rows, query)
    header = f"Danh sách phim trong hệ thống ({_describe_filters(query)}): {len(movies)} phim."
    if movies:
        text = header + "\n" + "\n".join(_movie_line(row) for row in movies)
    else:
        text = header + "\nKhông có phim nào khớp điều kiện."
    source = {
        "citation": 1,
        "source_type": "MOVIE_LIST",
        "source": "database:movies",
        "label": "Danh sách phim của Cinem",
        "chunk_id": "database:movies#catalog",
        "chunk_index": None,
        "chunk_start": 0,
        "chunk_end": len(text),
        "score": None,
        "text": text,
        "start": 0,
        "end": len(text),
    }
    if movies:
        names = ", ".join(row["title"] for row in movies[:10])
        more = f" và {len(movies) - 10} phim khác" if len(movies) > 10 else ""
        fallback = f"Các phim phù hợp: {names}{more} [1]."
    else:
        fallback = "Hiện không có phim nào khớp điều kiện bạn hỏi [1]."
    return source, fallback


def is_recommendation(question: str) -> bool:
    return bool(_RECOMMEND.search(fold(question)))


_REVIEWISH = re.compile(
    r"(?<!\w)(?:khen|nhan xet|review|dien xuat|cam nhan|khan gia|danh gia the nao)(?!\w)"
)


def wants_reviews(question: str) -> bool:
    """Recommendations and audience-opinion questions also need review chunks."""

    text = fold(question)
    return bool(_RECOMMEND.search(text) or _REVIEWISH.search(text))


# --- Showtimes of one day ("hôm nay chiếu phim nào?") -------------------------

VN = ZoneInfo("Asia/Ho_Chi_Minh")
WEEKDAY_LABELS = ("thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy", "Chủ nhật")
# Part of day -> [start hour, end hour). Matched on the accented text, because
# unaccented "toi" is also "tôi" (I).
DAY_PARTS = (
    ("buổi tối", re.compile(r"(?<!\w)(?:tối(?!\s+(?:đa|thiểu))|đêm|toi nay|toi mai)(?!\w)"), 17, 24),
    ("buổi chiều", re.compile(r"(?<!\w)(?:chiều|chieu nay|chieu mai)(?!\w)"), 12, 17),
    ("buổi trưa", re.compile(r"(?<!\w)trưa(?!\w)"), 11, 14),
    ("buổi sáng", re.compile(r"(?<!\w)(?:sáng|sang nay|sang mai)(?!\w)"), 0, 12),
)


def day_window(day: str, now: datetime | None = None) -> tuple[datetime, datetime] | None:
    """[from, to) of ``day`` in Vietnam time; today starts now, like the website."""

    start = datetime.combine(date.fromisoformat(day), dtime.min, tzinfo=VN)
    end = start + timedelta(days=1)
    now = now or datetime.now(VN)
    start = max(start, now)
    return (start, end) if start < end else None


def _day_part(question: str) -> tuple[str, int, int] | None:
    text = " ".join(question.lower().split())
    for label, pattern, first_hour, last_hour in DAY_PARTS:
        if pattern.search(text):
            return label, first_hour, last_hour
    return None


def _room_label(room_type: Any) -> str:
    return str(room_type or "").removeprefix("ROOM_") or "phòng"


def build_schedule_source(question: str, day: str, rows: list[dict[str, Any]],
                          now: datetime | None = None) -> tuple[dict[str, Any], str]:
    """Return (source, fallback answer) listing the movies with showtimes on ``day``."""

    now = now or datetime.now(VN)
    day_value = date.fromisoformat(day)
    part = _day_part(question)
    genre_names = sorted({genre for row in rows for genre in (row.get("genres") or ())})
    query = parse_catalog_query(question, genre_names)

    movies: dict[int, dict[str, Any]] = {}
    for row in rows:
        start = row["start_time"]
        local = start.astimezone(VN) if isinstance(start, datetime) else None
        if local is None or local.date() != day_value:
            continue
        if part and not part[1] <= local.hour < part[2]:
            continue
        movie = movies.setdefault(row["movie_id"], {**row, "times": []})
        room = row.get("room_name") or _room_label(row.get("room_type"))
        movie["times"].append(f"{local:%H:%M} ({room})")

    # Genre / kids / duration filters from the question; the status filter does
    # not apply, since having a showtime is what counts here.
    selected = select_movies(movies.values(), CatalogQuery(
        statuses=tuple({movie.get("status") for movie in movies.values()}), genres=query.genres,
        kids=query.kids, max_minutes=query.max_minutes, min_minutes=query.min_minutes,
    ))
    selected.sort(key=lambda movie: (movie["times"][0][:5], movie["title"]))

    label = f"{WEEKDAY_LABELS[day_value.weekday()]} {day_value:%d/%m/%Y}"
    scope = [label]
    if part:
        scope.append(part[0])
    if day_value == now.date():
        scope.append(f"chỉ tính suất bắt đầu sau {now:%H:%M}")
    filters = [] if not (query.genres or query.kids) else [_describe_filters(CatalogQuery(
        statuses=(), genres=query.genres, kids=query.kids)).lstrip("; ")]
    total = sum(len(movie["times"]) for movie in selected)
    header = (f"Lịch chiếu {', '.join(scope + filters)}: {len(selected)} phim, {total} suất "
              "(giờ Việt Nam, đang mở bán hoặc sắp mở bán).")
    lines = [
        f"- {movie['title']} | {', '.join(movie.get('genres') or ()) or 'chưa phân loại'} | "
        f"{movie.get('duration_minutes') or '?'} phút | {movie.get('age_rating') or 'chưa phân loại'} | "
        f"Suất: {'; '.join(movie['times'])}"
        for movie in selected
    ]
    text = header + "\n" + ("\n".join(lines) if lines else "Không có suất chiếu nào phù hợp.")
    source = {
        "citation": 1,
        "source_type": "SHOWTIME_LIST",
        "source": "database:showtimes",
        "label": f"Lịch chiếu {label}",
        "chunk_id": f"database:showtimes#{day}",
        "chunk_index": None,
        "chunk_start": 0,
        "chunk_end": len(text),
        "score": None,
        "text": text,
        "start": 0,
        "end": len(text),
    }
    if selected:
        listed = "; ".join(
            f"{movie['title']} ({', '.join(time[:5] for time in movie['times'])})" for movie in selected
        )
        fallback = f"Lịch chiếu {label}: {listed} [1]."
    else:
        fallback = f"Hiện không còn suất chiếu nào phù hợp vào {label} [1]."
    return source, fallback
