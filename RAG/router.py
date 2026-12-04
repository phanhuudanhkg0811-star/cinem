"""Hybrid intent routing for static RAG and live Cinem backend data."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
import re
from typing import Any
from zoneinfo import ZoneInfo

from . import config
from .embeddings import SentenceTransformerEmbedder, Vector


ATOMIC_INTENTS = ("STATIC_RAG", "DYNAMIC_PRICE", "SHOWTIMES", "SEAT_AVAILABILITY")
VN = ZoneInfo("Asia/Ho_Chi_Minh")

PROTOTYPES = {
    "STATIC_RAG": [
        "Chính sách hoàn vé như thế nào?", "Quên mang vé thì phải làm sao?",
        "Mã QR không quét được thì sao?", "Phim này nói về nội dung gì?",
        "Khán giả đánh giá phim này thế nào?", "Phim Mai có những nhận xét gì?",
        "Vì sao ghế VIP đắt hơn ghế thường?", "Quy tắc phụ thu và ưu đãi là gì?",
        "Chính sách giá giờ vàng hoạt động ra sao?", "Rạp có những loại ghế nào?",
        "Thanh toán bằng phương thức nào?", "Đặt vé nhóm như thế nào?",
        "Làm sao đổi suất chiếu?", "Sau khi thanh toán nhận vé ở đâu?",
        "Độ tuổi nào được xem phim này?",
    ],
    "DYNAMIC_PRICE": [
        "Vé phim này bao nhiêu tiền?", "Giá ghế VIP hôm nay là bao nhiêu?",
        "Vé suất 20 giờ hôm nay giá bao nhiêu?", "Tính tiền cho hai vé IMAX.",
        "Số tiền phải trả cho ghế VIP là bao nhiêu?", "Giá vé hiện tại của phòng IMAX là bao nhiêu?",
        "Một vé 3D tối nay bao nhiêu tiền?", "Giá ghế Sweetbox trong suất này?",
        "Vé học sinh cho suất này hết bao nhiêu?", "Giá vé theo suất chiếu này là bao nhiêu?",
        "Mua ba ghế VIP thì tổng tiền bao nhiêu?", "Giá vé hôm nay cần thanh toán bao nhiêu?",
        "Vé VIP suất 20h hôm nay giá bao nhiêu?", "Cho tôi báo giá vé phim này.",
        "Giá vé hiện tại của suất chiếu là bao nhiêu?",
    ],
    "SHOWTIMES": [
        "Phim này hôm nay chiếu lúc mấy giờ?", "Phim Dune hôm nay có những suất nào?",
        "Lịch chiếu phim A là gì?", "Tối nay phim này có chiếu không?",
        "Có khung giờ nào cho phim này?", "Phim này chiếu lúc nào?",
        "Các suất chiếu của phim hôm nay.", "Ngày mai phim này có suất nào?",
        "Suất IMAX của phim này là mấy giờ?", "Cho tôi xem lịch chiếu Dune.",
        "Rạp đang chiếu phim này vào những giờ nào?", "Phim A có suất lúc 20h không?",
        "Tìm suất chiếu gần nhất của phim này.", "Lịch chiếu hôm nay của phim là gì?",
        "Phim này còn suất chiếu nào buổi tối?",
    ],
    "SEAT_AVAILABILITY": [
        "Suất 20h còn ghế không?", "Tối nay phim A còn chỗ không?",
        "Ghế VIP còn không?", "Còn bao nhiêu chỗ ngồi?",
        "Suất này còn ghế trống nào?", "Phim Dune lúc 20h còn ghế VIP không?",
        "Có thể chọn ghế nào cho suất này?", "Ghế nào đang available?",
        "Phòng IMAX còn ghế trống không?", "Suất chiếu này đã hết chỗ chưa?",
        "Còn ghế Sweetbox không?", "Cho tôi xem sơ đồ ghế còn trống.",
        "Tối nay còn chỗ cho phim này không?", "Số ghế còn lại của suất này là bao nhiêu?",
        "Suất 20h còn những ghế VIP nào?",
    ],
}


@dataclass(frozen=True)
class RouterDecision:
    intent: str
    confidence: float
    method: str
    entities: dict[str, Any] = field(default_factory=dict)
    missing: tuple[str, ...] = ()
    sub_intents: tuple[str, ...] = ()
    needs_clarification: bool = False
    ambiguities: tuple[str, ...] = ()
    candidates: dict[str, float] = field(default_factory=dict)

    def as_dict(self) -> dict[str, Any]:
        return {
            "intent": self.intent,
            "confidence": round(self.confidence, 4),
            "method": self.method,
            "needs_clarification": self.needs_clarification,
            "sub_intents": list(self.sub_intents),
            "entities": dict(self.entities),
            "missing": list(self.missing),
            "ambiguities": list(self.ambiguities),
            "candidates": {key: round(value, 4) for key, value in self.candidates.items()},
        }


def normalize_question(question: str) -> str:
    value = " ".join(question.strip().lower().split())
    for source, target in ((" ko ", " không "), (" hok ", " không "),
                           (" khong ", " không "), (" dc ", " được "),
                           (" đc ", " được ")):
        value = f" {value} ".replace(source, target).strip()
    return " ".join(value.split())


def _contains(text: str, phrases: tuple[str, ...]) -> bool:
    return any(phrase in text for phrase in phrases)


def _today() -> date:
    return datetime.now(VN).date()


def _parse_date(text: str) -> str | None:
    today = _today()
    if _contains(text, ("hôm nay", "hom nay", "tối nay", "toi nay")):
        return today.isoformat()
    if _contains(text, ("ngày mai", "ngay mai", "tối mai", "toi mai")):
        return (today + timedelta(days=1)).isoformat()
    match = re.search(r"\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b", text)
    if match:
        day, month, year = int(match.group(1)), int(match.group(2)), int(match.group(3) or today.year)
        try:
            return date(year, month, day).isoformat()
        except ValueError:
            return None
    weekdays = {
        "thứ 2": 0, "thứ hai": 0, "thứ 3": 1, "thứ ba": 1,
        "thứ 4": 2, "thứ tư": 2, "thứ 5": 3, "thứ năm": 3,
        "thứ 6": 4, "thứ sáu": 4, "thứ 7": 5, "thứ bảy": 5,
        "chủ nhật": 6,
    }
    for label, weekday in weekdays.items():
        if label in text:
            return (today + timedelta(days=(weekday - today.weekday()) % 7)).isoformat()
    return None


def _parse_time(text: str) -> str | None:
    match = re.search(r"\b(\d{1,2})(?::|h| giờ)\s*(\d{1,2})?\s*(sáng|chiều|tối)?\b", text)
    if not match:
        return None
    hour, minute, period = int(match.group(1)), int(match.group(2) or 0), match.group(3)
    if period in {"chiều", "tối"} and hour < 12:
        hour += 12
    return f"{hour:02d}:{minute:02d}" if 0 <= hour <= 23 and 0 <= minute <= 59 else None


def _extract_movie(text: str) -> str | None:
    match = re.search(r"\bphim\s+(.+?)(?=\s+(?:hôm|hom|ngày|ngay|tối|toi|lúc|luc|suất|suat|chiếu|chieu|giá|gia|bao|nhiêu|nhieu|còn|con|có|co|và|va|thế|the|nào|nao)\b|[?,.;]|$)", text)
    if not match:
        return None
    value = match.group(1).strip()
    return None if value in {"này", "nay"} else value


def extract_entities(question: str) -> dict[str, Any]:
    text = normalize_question(question)
    entities: dict[str, Any] = {
        "movie": _extract_movie(text), "movie_id": None, "date": _parse_date(text),
        "time": _parse_time(text), "showtime_id": None, "room_type": None,
        "seat_type": None, "quantity": None, "customer_type": None,
    }
    showtime = re.search(r"\bshowtime\s*(?:id)?\s*[:#]?\s*(\d+)\b", text)
    if showtime:
        entities["showtime_id"] = int(showtime.group(1))
    if "imax" in text:
        entities["room_type"] = "ROOM_IMAX"
    elif re.search(r"\b3d\b", text):
        entities["room_type"] = "ROOM_3D"
    elif re.search(r"\b2d\b", text):
        entities["room_type"] = "ROOM_2D"
    if "sweetbox" in text or "ghế đôi" in text or "ghe doi" in text:
        entities["seat_type"] = "SWEETBOX"
    elif re.search(r"\bvip\b", text) or "ghế cao cấp" in text:
        entities["seat_type"] = "VIP"
    elif "standard" in text or "ghế thường" in text:
        entities["seat_type"] = "STANDARD"
    quantity = re.search(r"\b(\d+)\s*(?:vé|ve|ghế|ghe)\b", text)
    if quantity:
        entities["quantity"] = int(quantity.group(1))
    if _contains(text, ("học sinh", "sinh viên", "hoc sinh", "sinh vien")):
        entities["customer_type"] = "STUDENT"
    elif _contains(text, ("người cao tuổi", "nguoi cao tuoi")):
        entities["customer_type"] = "SENIOR"
    elif _contains(text, ("thành viên", "thanh vien")):
        entities["customer_type"] = "MEMBER"
    return entities


def _rule_scores(text: str) -> tuple[dict[str, float], list[str]]:
    scores = {intent: 0.0 for intent in ATOMIC_INTENTS}
    ambiguities: list[str] = []
    price_exact = _contains(text, (
        "giá vé", "gia ve", "giá hiện tại", "gia hien tai", "giá bao nhiêu",
        "gia bao nhieu", "bao nhiêu tiền", "bao nhieu tien", "tính tiền",
        "tinh tien", "phải trả", "phai tra", "mức phí", "muc phi", "báo giá", "bao gia",
    ))
    price_explanation = _contains(text, (
        "chính sách giá", "chinh sach gia", "quy tắc giá", "quy tac gia",
        "giờ vàng", "gio vang", "phụ thu", "phu thu", "ưu đãi", "uu dai",
        "vì sao", "vi sao", "tại sao", "tai sao", "giải thích", "giai thich",
    ))
    showtime = _contains(text, (
        "lịch chiếu", "lich chieu", "suất chiếu", "suat chieu", "suất nào", "suat nao",
        "mấy giờ", "may gio", "chiếu lúc nào", "chieu luc nao", "khung giờ", "khung gio",
    ))
    seats = _contains(text, (
        "còn ghế", "con ghe", "ghế trống", "ghe trong", "còn chỗ", "con cho",
        "chỗ ngồi", "cho ngoi", "available", "hết chỗ", "het cho",
    ))
    static = _contains(text, (
        "chính sách", "chinh sach", "quy định", "quy dinh", "faq", "hoàn vé", "hoan ve",
        "đổi vé", "doi ve", "quên mang", "quen mang", "mã qr", "ma qr", "nội dung",
        "noi dung", "review", "đánh giá", "danh gia", "loại ghế", "loai ghe",
        "giá cơ sở", "gia co so",
    ))
    if seats:
        scores["SEAT_AVAILABILITY"] = 0.98
    if showtime:
        scores["SHOWTIMES"] = 0.98
    if (("bao nhiêu" in text or "bao nhieu" in text) and
            not price_explanation and _contains(text, ("vip", "imax", "3d", "2d", "sweetbox", "suất", "suat"))):
        price_exact = True
    if price_exact or ("giá" in text and not price_explanation and _contains(text, ("hôm nay", "suất", "vip", "imax"))):
        scores["DYNAMIC_PRICE"] = 0.98
    if static or price_explanation:
        scores["STATIC_RAG"] = 0.96
    if ("bao nhiêu" in text or "bao nhieu" in text) and not price_exact and not seats and not showtime and not static:
        ambiguities.append("price_or_duration_or_rating")
    if _contains(text, ("bắp", "bap", "nước", "nuoc", "f&b", "combo")) and ("giá" in text or "bao nhiêu" in text):
        ambiguities.append("unsupported_fnb_price")
    return scores, ambiguities


def _dot(left: Vector, right: Vector) -> float:
    return max(-1.0, min(1.0, sum(value * right.get(key, 0.0) for key, value in left.items()))) if left and right else 0.0


class IntentRouter:
    """Classify questions with high-precision rules and cached prototype vectors."""

    def __init__(self):
        self._prototype_vectors: dict[str, list[Vector]] | None = None

    def _semantic_scores(self, query: Vector, embedder: SentenceTransformerEmbedder | None) -> dict[str, float]:
        if embedder is None:
            return {}
        if self._prototype_vectors is None:
            try:
                self._prototype_vectors = {
                    intent: embedder.encode(sentences, task_type="RETRIEVAL_DOCUMENT")
                    for intent, sentences in PROTOTYPES.items()
                }
                if any(len(vectors) != len(PROTOTYPES[intent]) for intent, vectors in self._prototype_vectors.items()):
                    self._prototype_vectors = {}
            except (RuntimeError, ValueError, TypeError):
                self._prototype_vectors = {}
        return {
            intent: max((_dot(query, vector) for vector in vectors), default=0.0)
            for intent, vectors in self._prototype_vectors.items()
        }

    @staticmethod
    def _split_clauses(text: str) -> list[str]:
        clauses = [part.strip() for part in re.split(r"[,;]|\s+và\s+|\s+va\s+|\s+đồng thời\s+", text) if part.strip()]
        return clauses if len(clauses) > 1 else []

    @staticmethod
    def _missing_slots(intent: str, entities: dict[str, Any]) -> list[str]:
        if intent == "SHOWTIMES":
            return ["movie_or_showtime"] if not entities.get("movie") and not entities.get("showtime_id") else []
        if intent == "SEAT_AVAILABILITY":
            missing = []
            if not entities.get("movie") and not entities.get("showtime_id"):
                missing.append("movie_or_showtime")
            if not entities.get("time") and not entities.get("showtime_id"):
                missing.append("time_or_showtime")
            return missing
        if intent == "DYNAMIC_PRICE":
            missing = []
            if not entities.get("seat_type"):
                missing.append("seat_type")
            if not entities.get("date"):
                missing.append("date")
            if not entities.get("time") and not entities.get("showtime_id"):
                missing.append("time_or_showtime")
            if not entities.get("room_type") and not entities.get("movie") and not entities.get("showtime_id"):
                missing.append("room_or_showtime")
            return missing
        return []

    def _classify_atomic(self, question: str, query: Vector | None,
                         embedder: SentenceTransformerEmbedder | None) -> RouterDecision:
        text = normalize_question(question)
        entities = extract_entities(question)
        rules, ambiguities = _rule_scores(text)
        semantic_terms = ("phim", "vé", "ve", "giá", "gia", "suất", "suat", "ghế", "ghe",
                          "chỗ", "cho", "chiếu", "chieu", "lịch", "lich", "tối", "toi",
                          "hôm", "hom", "ngày", "ngay")
        use_semantic = query is not None and len(text.split()) >= 3 and _contains(text, semantic_terms)
        semantic = self._semantic_scores(query, embedder) if use_semantic else {}
        candidates = {intent: max(rules[intent], semantic.get(intent, 0.0))
                      for intent in ATOMIC_INTENTS
                      if rules[intent] or semantic.get(intent, 0.0)}
        if not candidates and ambiguities:
            return RouterDecision("CLARIFICATION", 0.0, "RULE", entities=entities,
                                  needs_clarification=True, ambiguities=tuple(ambiguities))
        if not candidates:
            return RouterDecision("STATIC_RAG", 0.0, "FALLBACK", entities=entities)
        ranked = sorted(candidates.items(), key=lambda item: (-item[1], item[0]))
        best_intent, best_score = ranked[0]
        second_score = ranked[1][1] if len(ranked) > 1 else 0.0
        method = "RULE_AND_EMBEDDING" if rules.get(best_intent, 0) and semantic else ("RULE" if rules.get(best_intent, 0) else "EMBEDDING")
        if ambiguities:
            return RouterDecision("CLARIFICATION", best_score, method, entities=entities,
                                  needs_clarification=True, ambiguities=tuple(ambiguities), candidates=candidates)
        if not rules.get(best_intent, 0) and (best_score < config.ROUTER_MIN_CONFIDENCE or best_score - second_score < config.ROUTER_MIN_MARGIN):
            return RouterDecision("STATIC_RAG", best_score, method, entities=entities, candidates=candidates)
        missing = self._missing_slots(best_intent, entities)
        return RouterDecision(best_intent, best_score, method, entities=entities,
                              missing=tuple(missing), needs_clarification=bool(missing), candidates=candidates)

    def classify(self, question: str, query: Vector | None = None,
                 embedder: SentenceTransformerEmbedder | None = None) -> RouterDecision:
        if not question.strip():
            raise ValueError("Câu hỏi không được để trống.")
        text = normalize_question(question)
        clauses = self._split_clauses(text)
        if clauses:
            clause_decisions = [self._classify_atomic(clause, None, None) for clause in clauses]
            intents = []
            for decision in clause_decisions:
                if decision.intent in ATOMIC_INTENTS and decision.confidence >= 0.9 and decision.intent not in intents:
                    intents.append(decision.intent)
            if len(intents) >= 2:
                return RouterDecision("MIXED", min((d.confidence for d in clause_decisions), default=0.0),
                                      "RULE", entities=extract_entities(question), sub_intents=tuple(intents),
                                      candidates={intent: 1.0 for intent in intents})
        return self._classify_atomic(question, query, embedder)


def clarification_text(decision: RouterDecision) -> str:
    if "unsupported_fnb_price" in decision.ambiguities:
        return "Mình chưa hỗ trợ tra cứu giá bắp nước trong CinemBot. Bạn muốn hỏi về giá vé phim nào không?"
    if "price_or_duration_or_rating" in decision.ambiguities:
        return "Bạn muốn hỏi giá vé, thời lượng hay điểm đánh giá của phim?"
    if decision.intent == "DYNAMIC_PRICE":
        return "Bạn vui lòng cho biết loại ghế, ngày và giờ hoặc suất chiếu cần báo giá."
    if decision.intent == "SHOWTIMES":
        return "Bạn vui lòng cho biết tên phim cần xem lịch chiếu."
    if decision.intent == "SEAT_AVAILABILITY":
        return "Bạn vui lòng cho biết tên phim và giờ hoặc mã suất chiếu cần kiểm tra ghế."
    return "Mình cần thêm thông tin để xử lý câu hỏi này."
