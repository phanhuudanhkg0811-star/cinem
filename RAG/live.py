"""Read-only adapters and orchestration for live Cinem backend data."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
import json
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

from . import config
from .router import RouterDecision


VN = ZoneInfo("Asia/Ho_Chi_Minh")
MAX_LISTED_SEATS = 10
BACKEND_UNAVAILABLE = "Hiện chưa thể kiểm tra dữ liệu trực tiếp từ Backend. Bạn vui lòng thử lại sau."


class BackendApiError(RuntimeError):
    """The live backend could not provide a trustworthy answer."""


class NeedsClarification(RuntimeError):
    """The user supplied too little information for a live lookup."""


class BackendApiClient:
    """Small JSON client for public, read-only Cinem endpoints."""

    def __init__(self, base_url: str | None = None, timeout: float | None = None):
        self.base_url = (base_url or config.BACKEND_BASE_URL).rstrip("/")
        self.timeout = timeout if timeout is not None else config.BACKEND_TIMEOUT_SECONDS

    def _request(self, method: str, path: str, *, params: dict[str, Any] | None = None,
                 body: dict[str, Any] | None = None) -> Any:
        query = ""
        if params:
            encoded = urlencode({key: value for key, value in params.items() if value is not None})
            query = f"?{encoded}"
        payload = None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
        request = Request(
            f"{self.base_url}{path}{query}",
            data=payload,
            headers={"Accept": "application/json", "Content-Type": "application/json"},
            method=method,
        )
        try:
            with urlopen(request, timeout=self.timeout) as response:
                result = json.loads(response.read().decode("utf-8"))
        except HTTPError as exc:
            raise BackendApiError(f"Backend API {method} {path} returned HTTP {exc.code}.") from None
        except (URLError, TimeoutError, OSError, UnicodeDecodeError, json.JSONDecodeError):
            raise BackendApiError(f"Backend API {method} {path} is unavailable.") from None
        if isinstance(result, dict) and result.get("success") is False:
            raise BackendApiError(str(result.get("message") or "Backend rejected the request."))
        return result.get("data") if isinstance(result, dict) and "data" in result else result

    def search_movies(self, query: str) -> list[dict[str, Any]]:
        data = self._request("GET", "/v1/movies", params={"query": query, "page": 1, "limit": 5})
        items = data.get("items", []) if isinstance(data, dict) else data
        return [item for item in items if isinstance(item, dict)] if isinstance(items, list) else []

    def showtimes(self, movie_id: int, day: str) -> list[dict[str, Any]]:
        data = self._request("GET", "/v1/showtimes", params={"movieId": movie_id, "date": day})
        return [item for item in data if isinstance(item, dict)] if isinstance(data, list) else []

    def seat_map(self, showtime_id: int) -> dict[str, Any]:
        data = self._request("GET", f"/v1/showtimes/{showtime_id}/seats")
        return data if isinstance(data, dict) else {}

    def price_quote(self, room_type: str, seat_type: str, day: str, time: str,
                   customer_type: str | None = None) -> dict[str, Any]:
        data = self._request(
            "POST", "/v1/public/pricing/quote",
            body={"roomType": room_type, "seatType": seat_type, "date": day,
                  "time": time, "customerType": customer_type},
        )
        return data if isinstance(data, dict) else {}


class _CachedBackend:
    """Per-question memo so the parts of a MIXED question share Backend reads."""

    def __init__(self, client: BackendApiClient):
        self._client = client
        self._cache: dict[tuple, Any] = {}

    def _get(self, key: tuple, load: Callable[[], Any]) -> Any:
        if key not in self._cache:
            self._cache[key] = load()
        return self._cache[key]

    def search_movies(self, query: str) -> list[dict[str, Any]]:
        return self._get(("movies", query), lambda: self._client.search_movies(query))

    def showtimes(self, movie_id: int, day: str) -> list[dict[str, Any]]:
        return self._get(("showtimes", movie_id, day), lambda: self._client.showtimes(movie_id, day))

    def seat_map(self, showtime_id: int) -> dict[str, Any]:
        return self._get(("seats", showtime_id), lambda: self._client.seat_map(showtime_id))

    def price_quote(self, *args: Any) -> dict[str, Any]:
        return self._client.price_quote(*args)


@dataclass
class OperationResult:
    source: dict[str, Any]
    fallback: Callable[[int], str]


@dataclass
class OrchestrationResult:
    sources: list[dict[str, Any]]
    context: str
    fallback_answer: str
    clarification: str | None = None
    # Follow-up questions for parts of a MIXED request that could not be
    # answered while other parts succeeded.
    notes: list[str] = field(default_factory=list)


def _source(source_type: str, label: str, path: str, text: str) -> dict[str, Any]:
    return {
        "citation": None,
        "source_type": source_type,
        "source": f"backend:{path}",
        "label": label,
        "chunk_id": f"backend:{path}",
        "chunk_index": None,
        "chunk_start": 0,
        "chunk_end": len(text),
        "score": None,
        "text": text,
        "start": 0,
        "end": len(text),
    }


def _money(value: Any, what: str) -> int:
    """Return a Backend price, refusing to invent one when it is missing."""
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise BackendApiError(f"Backend did not return a valid {what}.")
    return value


def _format_vnd(value: int) -> str:
    return f"{value:,}".replace(",", ".")


def _as_datetime(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


class LiveDataOrchestrator:
    """Resolve entities and call live read APIs in dependency order."""

    def __init__(self, client: BackendApiClient | None = None):
        self.client = client or BackendApiClient()

    @staticmethod
    def _resolve_movie(items: list[dict[str, Any]], title: str) -> dict[str, Any]:
        wanted = title.casefold().strip()
        exact = [item for item in items if str(item.get("title", "")).casefold().strip() == wanted]
        candidates = exact or items
        if len(candidates) == 1:
            return candidates[0]
        if not candidates:
            raise NeedsClarification(f"Không tìm thấy phim '{title}'.")
        names = ", ".join(str(item.get("title", "")) for item in candidates[:5])
        raise NeedsClarification(f"Có nhiều phim phù hợp: {names}. Bạn muốn hỏi phim nào?")

    def _movie(self, entities: dict[str, Any]) -> dict[str, Any] | None:
        if entities.get("movie_id"):
            return {"id": entities["movie_id"], "title": entities.get("movie") or "phim đã chọn"}
        title = entities.get("movie")
        if not title:
            return None
        movie = self._resolve_movie(self.client.search_movies(title), title)
        entities["movie_id"] = movie.get("id")
        entities["movie"] = movie.get("title") or title
        return movie

    @staticmethod
    def _select_showtime(items: list[dict[str, Any]], entities: dict[str, Any]) -> dict[str, Any]:
        candidates = items
        wanted_time = entities.get("time")
        if wanted_time:
            candidates = [item for item in candidates
                          if (_as_datetime(item.get("startTime")) is not None and
                              _as_datetime(item.get("startTime")).astimezone(VN).strftime("%H:%M") == wanted_time)]
        room_type = entities.get("room_type")
        if room_type:
            format_name = {"ROOM_2D": "2D", "ROOM_3D": "3D", "ROOM_IMAX": "IMAX"}[room_type]
            candidates = [item for item in candidates if item.get("format") == format_name]
        if len(candidates) == 1:
            return candidates[0]
        if not candidates:
            raise NeedsClarification("Không tìm thấy suất chiếu phù hợp với ngày, giờ hoặc phòng bạn chọn.")
        options = ", ".join(
            _as_datetime(item.get("startTime")).astimezone(VN).strftime("%H:%M")
            if _as_datetime(item.get("startTime")) else str(item.get("startTime"))
            for item in candidates[:6]
        )
        raise NeedsClarification(f"Có nhiều suất chiếu phù hợp ({options}). Bạn muốn kiểm tra suất nào?")

    def _resolve_showtime(self, entities: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
        if entities.get("showtime_id"):
            seat_map = self.client.seat_map(int(entities["showtime_id"]))
            return {"id": entities["showtime_id"], "startTime": seat_map.get("startTime"),
                    "roomType": seat_map.get("roomType"), "roomName": seat_map.get("roomName"),
                    "movieTitle": seat_map.get("movieTitle")}, seat_map
        movie = self._movie(entities)
        if not movie or not movie.get("id"):
            raise NeedsClarification("Bạn vui lòng cho biết tên phim hoặc mã suất chiếu.")
        day = entities.get("date") or datetime.now(VN).date().isoformat()
        items = self.client.showtimes(int(movie["id"]), day)
        showtime = self._select_showtime(items, entities)
        seat_map = self.client.seat_map(int(showtime["id"]))
        return showtime, seat_map

    def _showtime_operation(self, decision: RouterDecision) -> OperationResult:
        entities = decision.entities
        movie = self._movie(entities)
        if not movie or not movie.get("id"):
            raise NeedsClarification("Bạn vui lòng cho biết tên phim cần xem lịch chiếu.")
        day = entities.get("date") or datetime.now(VN).date().isoformat()
        items = self.client.showtimes(int(movie["id"]), day)
        lines = []
        for item in items:
            start = _as_datetime(item.get("startTime"))
            time_text = start.astimezone(VN).strftime("%H:%M") if start else str(item.get("startTime", ""))
            lines.append(f"{time_text} - {item.get('format', 'phòng')} ({item.get('roomName', 'rạp')})")
        text = f"Phim {movie.get('title', entities.get('movie'))} ngày {day} có các suất: " + ("; ".join(lines) if lines else "không có suất phù hợp")
        path = f"/v1/showtimes?movieId={movie['id']}&date={day}"
        return OperationResult(_source("API_SHOWTIMES", "Lịch chiếu trực tiếp", path, text),
                               lambda citation: f"Lịch chiếu hiện tại: {text} [{citation}].")

    def _seat_operation(self, decision: RouterDecision) -> OperationResult:
        entities = decision.entities
        showtime, seat_map = self._resolve_showtime(entities)
        wanted_type = entities.get("seat_type")
        seats = [seat for seat in seat_map.get("seats", []) if isinstance(seat, dict)]
        available = [seat for seat in seats if seat.get("status") == "AVAILABLE" and
                     (not wanted_type or seat.get("seatType") == wanted_type)]
        codes = ", ".join(str(seat.get("seatCode")) for seat in available[:MAX_LISTED_SEATS])
        if len(available) > MAX_LISTED_SEATS:
            codes += f" và {len(available) - MAX_LISTED_SEATS} ghế khác"
        text = f"Suất {showtime.get('id')} ({showtime.get('roomName', '')}) có {len(available)} ghế {wanted_type or 'phù hợp'} còn trống: {codes or 'không còn ghế phù hợp'}."
        path = f"/v1/showtimes/{showtime.get('id')}/seats"
        return OperationResult(_source("API_SEAT_AVAILABILITY", "Sơ đồ ghế thời gian thực", path, text),
                               lambda citation: f"Hiện có {len(available)} ghế phù hợp còn trống: {codes or 'không có'} [{citation}].")

    def _price_operation(self, decision: RouterDecision) -> OperationResult:
        entities = decision.entities
        seat_type = entities.get("seat_type")
        if not seat_type:
            raise NeedsClarification("Bạn vui lòng cho biết loại ghế cần báo giá, ví dụ Standard, VIP hoặc Sweetbox.")
        quantity = int(entities.get("quantity") or 1)
        if entities.get("showtime_id") or entities.get("movie"):
            return self._showtime_price_operation(entities, seat_type, quantity)
        room_type = entities.get("room_type")
        if not room_type or not entities.get("date") or not entities.get("time"):
            raise NeedsClarification("Bạn vui lòng cho biết phòng, ngày và giờ hoặc mã suất chiếu cần báo giá.")
        quote = self.client.price_quote(room_type, seat_type, entities["date"], entities["time"], entities.get("customer_type"))
        unit = _money(quote.get("finalPrice"), "finalPrice")
        unit_text, total_text = _format_vnd(unit), _format_vnd(unit * quantity)
        text = f"Giá hiện tại của ghế {seat_type} tại {room_type} lúc {entities['time']} ngày {entities['date']} là {unit_text} đồng mỗi ghế; số lượng {quantity} là {total_text} đồng."
        source = _source("API_DYNAMIC_PRICE", "Báo giá trực tiếp từ Backend", "/v1/public/pricing/quote", text)
        return OperationResult(source, lambda citation: f"Giá hiện tại là {unit_text} đồng mỗi ghế, tổng cộng {total_text} đồng [{citation}].")

    def _showtime_price_operation(self, entities: dict[str, Any], seat_type: str,
                                  quantity: int) -> OperationResult:
        """Quote from the showtime seat map, the same price checkout charges.

        The generic pricing quote starts from the room's STANDARD matrix
        price, while booking starts from the showtime's own base price, so
        the two can differ for the same seat.
        """
        showtime, seat_map = self._resolve_showtime(entities)
        prices = {
            _money(seat.get("price"), "seat price")
            for seat in seat_map.get("seats", [])
            if isinstance(seat, dict) and seat.get("seatType") == seat_type
        }
        if not prices:
            raise NeedsClarification(f"Suất chiếu này không có ghế {seat_type}. Bạn muốn hỏi loại ghế khác không?")
        if len(prices) > 1:
            raise BackendApiError("Backend returned several prices for one seat type.")
        unit = prices.pop()
        unit_text, total_text = _format_vnd(unit), _format_vnd(unit * quantity)
        start = _as_datetime(showtime.get("startTime") or seat_map.get("startTime"))
        when = start.astimezone(VN).strftime("%H:%M ngày %Y-%m-%d") if start else "đã chọn"
        room = seat_map.get("roomName") or showtime.get("roomName") or ""
        text = (f"Giá ghế {seat_type} của suất {when} ({room}) là {unit_text} đồng mỗi ghế; "
                f"số lượng {quantity} là {total_text} đồng.")
        if entities.get("customer_type"):
            text += " Giá này theo sơ đồ ghế của suất chiếu, chưa tính ưu đãi theo đối tượng khách hàng."
        # A distinct path keeps this source apart from the seat-availability
        # source of the same showtime in MIXED answers.
        path = f"/v1/showtimes/{showtime.get('id')}/seats#price={seat_type}"
        source = _source("API_DYNAMIC_PRICE", "Giá ghế theo suất chiếu", path, text)
        return OperationResult(source, lambda citation: f"Giá hiện tại là {unit_text} đồng mỗi ghế, tổng cộng {total_text} đồng [{citation}].")

    def execute(self, decision: RouterDecision) -> OrchestrationResult:
        # A fresh orchestrator per question keeps the read cache request-local
        # (the HTTP server answers questions on several threads).
        return LiveDataOrchestrator(_CachedBackend(self.client))._execute(decision)

    def _execute(self, decision: RouterDecision) -> OrchestrationResult:
        if decision.intent == "CLARIFICATION":
            return OrchestrationResult([], "", "", "Cần làm rõ câu hỏi trước khi tra cứu dữ liệu động.")
        handlers = {
            "SHOWTIMES": self._showtime_operation,
            "SEAT_AVAILABILITY": self._seat_operation,
            "DYNAMIC_PRICE": self._price_operation,
        }
        intents = list(decision.sub_intents) if decision.intent == "MIXED" else [decision.intent]
        operations: list[OperationResult] = []
        problems: list[str] = []
        # Each part runs independently: one part missing a detail must not
        # discard the parts of a MIXED question that were answered.
        for intent in intents:
            handler = handlers.get(intent)
            if handler is None:
                continue
            try:
                operations.append(handler(decision))
            except NeedsClarification as exc:
                problems.append(str(exc))
            except BackendApiError:
                problems.append(BACKEND_UNAVAILABLE)
        problems = list(dict.fromkeys(problems))
        if not operations:
            return OrchestrationResult([], "", "", problems[0] if problems else None)
        sources, context_parts, fallback_parts = [], [], []
        for index, operation in enumerate(operations, start=1):
            source = dict(operation.source)
            source["citation"] = index
            sources.append(source)
            context_parts.append(
                f"[{index}]\nLoại nguồn: LIVE_API_CONTEXT\nNguồn: {source['source']}\n"
                f"Nhãn: {source['label']}\nNội dung: {source['text']}"
            )
            fallback_parts.append(operation.fallback(index))
        return OrchestrationResult(sources, "\n\n".join(context_parts), " ".join(fallback_parts),
                                   notes=problems)
