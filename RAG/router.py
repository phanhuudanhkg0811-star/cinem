"""Hybrid intent routing for static RAG and live Cinem backend data."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
import re
import time as _clock
import unicodedata
from typing import Any, Callable, Iterable
from zoneinfo import ZoneInfo

from . import config
from .embeddings import SentenceTransformerEmbedder, Vector


ATOMIC_INTENTS = ("STATIC_RAG", "DYNAMIC_PRICE", "SHOWTIMES", "SEAT_AVAILABILITY")
# Whole-catalog questions ("phim nào đang chiếu?") answered from every movie row,
# not from top-k chunks.  Not part of MIXED questions.
MOVIE_LIST = "MOVIE_LIST"
LIVE_INTENTS = ("DYNAMIC_PRICE", "SHOWTIMES", "SEAT_AVAILABILITY")
# Not a cinema question (greetings, thanks, chit-chat, "tôi là Thắng"): Gemini
# answers it as the cinema's chatbot, without retrieval and without sources.
# STATIC_RAG questions whose retrieval finds nothing also end up here.
OTHER = "OTHER"
# Earlier user questions searched for a movie/date/intent to carry over.
MAX_HISTORY_TURNS = 6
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
    entities: dict[str, Any] = field(default_factory=dict)
    sub_intents: tuple[str, ...] = ()
    ambiguities: tuple[str, ...] = ()


def normalize_question(question: str) -> str:
    value = " ".join(question.strip().lower().split())
    for source, target in ((" ko ", " không "), (" hok ", " không "),
                           (" khong ", " không "), (" dc ", " được "),
                           (" đc ", " được ")):
        value = f" {value} ".replace(source, target).strip()
    return " ".join(value.split())


def fold(text: str) -> str:
    """Lowercase and strip Vietnamese diacritics so each keyword is written once."""

    text = text.lower().replace("đ", "d")
    return "".join(ch for ch in unicodedata.normalize("NFD", text)
                   if unicodedata.category(ch) != "Mn")


def _phrases(*items: str) -> re.Pattern[str]:
    """Compile unaccented phrases matched on whole words ("diem" never hits "dia diem" alone)."""

    body = "|".join(re.escape(item) for item in sorted(items, key=len, reverse=True))
    return re.compile(rf"(?<!\w)(?:{body})(?!\w)")


def _contains(text: str, phrases: tuple[str, ...]) -> bool:
    return any(phrase in text for phrase in phrases)


def _today() -> date:
    return datetime.now(VN).date()


# A bare "mai" ("Rosetta mai chiếu mấy giờ?") means tomorrow, except the movie
# "Mai" ("phim Mai") and "khuyen mai" typed without accents.
_BARE_TOMORROW = re.compile(r"(?<!phim )(?<!khuyen )(?<!\w)mai(?!\w)")


def _parse_date(text: str) -> str | None:
    today = _today()
    if _contains(text, ("hôm nay", "hom nay", "ngày nay", "ngay nay", "bữa nay", "bua nay",
                        "tối nay", "toi nay", "chiều nay", "chieu nay", "sáng nay", "sang nay",
                        "trưa nay", "trua nay", "đêm nay", "dem nay")):
        return today.isoformat()
    if _contains(text, ("ngày mai", "ngay mai", "tối mai", "toi mai", "chiều mai", "chieu mai",
                        "sáng mai", "sang mai", "trưa mai", "trua mai")) or _BARE_TOMORROW.search(text):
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


_TIME = re.compile(r"\b(\d{1,2})(?::|h| giờ)\s*(\d{1,2})?\s*(sáng|chiều|tối)?\b")
# "dài 2 giờ", "thời lượng 2 giờ" describe a duration, not a start time.
_DURATION_BEFORE = re.compile(r"(?:dài|dai|thời lượng|thoi luong|mất|mat)\s+(?:khoảng\s+)?$")
# Evening words anywhere in the question ("tối nay lúc 8h"); "tối đa" means "at most".
_EVENING = re.compile(r"\b(?:tối(?!\s+đa)|chiều|toi nay|chieu nay)\b")
_MORNING = re.compile(r"\b(?:sáng|trưa)\b")


def _parse_time(text: str) -> str | None:
    for match in _TIME.finditer(text):
        if _DURATION_BEFORE.search(text[:match.start()]):
            continue
        hour, minute, period = int(match.group(1)), int(match.group(2) or 0), match.group(3)
        evening = period in {"chiều", "tối"} or (
            period is None and _EVENING.search(text) and not _MORNING.search(text))
        if evening and hour < 12:
            hour += 12
        return f"{hour:02d}:{minute:02d}" if 0 <= hour <= 23 and 0 <= minute <= 59 else None
    return None


# Words that end a movie name in the regex fallback ("phim dune dài..." -> "dune").
_MOVIE_STOP = (
    "hôm|hom|ngày|ngay|tối|toi|lúc|luc|suất|suat|chiếu|chieu|giá|gia|bao|nhiêu|nhieu|"
    "còn|con|có|co|và|va|thế|the|nào|nao|dài|dai|được|duoc|mấy|may|thời|thoi|"
    "đánh|danh|điểm|diem|bản|ban|thuộc|thuoc|là|la|kéo|keo|mất|mat|đang|dang|"
    "của|cua|khởi|khoi|ghế|ghe|vé|ve|imax|2d|3d|ra|thể|nội|noi|đạo|dao|diễn|dien|thì|thi"
)
_GENERIC_MOVIE_WORDS = re.compile(
    r"(?:nao|gi|nay|hay|moi|hot|hoat hinh|kinh di|hanh dong|tinh cam|vien tuong|"
    r"thieu nhi|tre em|chieu rap|dang chieu|sap chieu|cho|ve|de)(?!\w)"
)
_MOVIE_REGEX = re.compile(rf"\bphim\s+(.+?)(?=\s+(?:{_MOVIE_STOP})\b|[?,.;!]|$)")


def _extract_movie(text: str) -> str | None:
    """Regex fallback used when no known movie title matches the question."""

    match = _MOVIE_REGEX.search(text)
    if not match:
        return None
    value = match.group(1).strip()
    # "phim nào đang hot", "phim hoạt hình": a question word or genre, not a title.
    folded = fold(value)
    # "phim đó/này/kia" refers to an earlier movie; resolved from history.
    if folded in {"do", "nay", "kia", "no", "ay"} or _GENERIC_MOVIE_WORDS.match(folded):
        return None
    return value


def _title_key(title: str) -> str:
    return " ".join(re.sub(r"[^\w\s]", " ", fold(title)).split())


def _distinctive_word_title(title: str, key: str) -> bool:
    """A one-word title that cannot be an ordinary Vietnamese word."""

    return len(key) >= 4 and fold(title.strip()).lower() == title.strip().lower()


def _match_title(folded_text: str, titles: Iterable[tuple[int, str]]) -> tuple[int, str] | None:
    """Return the longest known title found in the question.

    Multi-word titles and one-word foreign titles ("Rosetta", "Digger") match
    anywhere. A one-word title that could be a Vietnamese word ("Mai", "Nhà":
    accented or shorter than four letters) must follow "phim", so that
    "ngày mai" (tomorrow) is not read as a movie.
    """

    text = " ".join(re.sub(r"[^\w\s]", " ", folded_text).split())
    best: tuple[int, str, str] | None = None
    for movie_id, title in titles:
        key = _title_key(title)
        if not key:
            continue
        pattern = rf"(?<!\w){re.escape(key)}(?!\w)"
        if " " not in key and not _distinctive_word_title(title, key):
            pattern = rf"(?<!\w)phim {re.escape(key)}(?!\w)"
        if re.search(pattern, text) and (best is None or len(key) > len(best[2])):
            best = (movie_id, title, key)
    return (best[0], best[1]) if best else None


def _movie_attr(folded: str) -> str | None:
    if _DURATION.search(folded):
        return "duration"
    if _RATING.search(folded):
        return "rating"
    if _MOVIE_INFO.search(folded):
        return "info"
    return None


def extract_entities(question: str, titles: Iterable[tuple[int, str]] | None = None) -> dict[str, Any]:
    text = normalize_question(question)
    folded = fold(text)
    entities: dict[str, Any] = {
        "movie": _extract_movie(text), "movie_id": None, "date": _parse_date(text),
        "time": _parse_time(text), "showtime_id": None, "room_type": None,
        "seat_type": None, "quantity": None, "customer_type": None,
        "movie_attr": _movie_attr(folded),
    }
    if titles:
        known = _match_title(folded, titles)
        if known:
            entities["movie_id"], entities["movie"] = known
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


# ---- Rule signals (matched on unaccented text, whole words) ----
_FNB = _phrases("bap", "bap nuoc", "nuoc ngot", "nuoc uong", "combo", "f&b", "do an", "popcorn")
_FNB_PRICE = _phrases("gia", "bao nhieu", "tien")
_SEATS = _phrases(
    "con ghe", "ghe trong", "con cho", "cho ngoi", "cho trong", "het cho", "het ghe",
    "available", "con ve", "het ve",
)
# "Ghế VIP còn không?": a seat word plus "còn ... không".
_SEAT_WORD = _phrases("ghe", "cho ngoi", "sweetbox")
_STILL_LEFT = re.compile(r"(?<!\w)con(?: \w+)? (?:khong|ko|trong|lai)(?!\w)")
_SHOWTIMES = _phrases(
    "lich chieu", "suat chieu", "suat nao", "co suat", "may gio", "chieu luc nao",
    "khung gio", "gio chieu", "chieu khi nao", "gio nao",
)
_COMPARISON = _phrases(
    "cao hon", "dat hon", "re hon", "thap hon", "mac hon", "so voi", "khac gi",
    "khac nhau", "chenh lech", "chenh",
)
_EXPLANATION = _phrases(
    "chinh sach gia", "quy tac gia", "gio vang", "phu thu", "uu dai", "vi sao",
    "tai sao", "giai thich",
)
_POLICY = _phrases(
    "chinh sach", "quy dinh", "faq", "hoan ve", "hoan tien", "doi ve", "huy ve",
    "quen mang", "ma qr", "loai ghe", "gia co so", "nhan ve", "dia diem", "dia chi",
    "khuyen mai", "thanh toan",
)
_DURATION = _phrases(
    "dai bao nhieu", "dai bao lau", "dai may", "bao nhieu phut", "may phut", "thoi luong",
    "bao lau", "keo dai", "may tieng", "bao nhieu tieng",
)
_RATING = _phrases(
    "bao nhieu sao", "may sao", "diem danh gia", "bao nhieu diem", "may diem",
    "diem trung binh", "danh gia", "review", "nhan xet", "khen", "rating",
)
_MOVIE_INFO = _phrases(
    "the loai", "dao dien", "dien vien", "noi dung", "tom tat", "khoi chieu",
    "do tuoi", "gioi han tuoi", "cot truyen", "ke ve",
)
_PRICE_EXACT = _phrases(
    "gia ve", "gia bao nhieu", "bao nhieu tien", "tinh tien", "phai tra", "muc phi",
    "bao gia", "gia hien tai", "tong tien", "het bao nhieu",
)
_LIVE_CUE = _phrases(
    "hom nay", "toi nay", "ngay mai", "suat", "vip", "imax", "sweetbox", "2d", "3d",
    "ghe doi", "standard",
)
_HOW_MUCH = _phrases("bao nhieu")
_PRICE_WORD = _phrases("gia")
_REVIEW_WORDS = _phrases("danh gia")
_MOVIE_LIST = _phrases(
    "phim nao", "phim gi", "nhung phim", "cac phim", "danh sach phim", "co phim",
    "phim dang chieu", "phim sap chieu", "goi y", "de xuat", "nen xem", "xem gi", "coi gi",
    "phim hay", "phim moi", "top", "hay nhat", "cao nhat",
)
# Follow-up markers: "còn thứ 7 thì sao?", "phim đó dài bao lâu?", "vậy còn VIP?".
_FOLLOW_UP = _phrases(
    "con", "thi sao", "the con", "vay con", "phim do", "phim nay", "phim kia", "no",
    "suat do", "suat nay", "cung vay", "luc do", "hom do", "the thi", "vay thi",
)
# Explicit references to the movie discussed before.
_MOVIE_REF = _phrases("phim do", "phim nay", "phim kia", "no", "bo phim do", "bo phim nay")
# "Suất đó / suất này": the showtime (hence its movie) from an earlier question.
_SHOWTIME_REF = _phrases("suat do", "suat nay", "suat kia", "suat vua roi", "suat tren")

LIVE_CONFIDENCE = 0.98
STATIC_CONFIDENCE = 0.96


# --- Small talk -------------------------------------------------------------
# A message is small talk only when it is short, contains a small-talk marker
# and mentions nothing about movies, tickets or the cinema; "chào bạn, phim X
# chiếu mấy giờ?" therefore still goes to the normal routes.
_SMALL_TALK_MAX_WORDS = 12
_SMALL_TALK_MARKERS = {
    "thanks": _phrases("cam on", "camon", "thanks", "thank you", "thank", "tks", "thx"),
    "bye": _phrases("tam biet", "bye", "goodbye", "hen gap lai", "ngu ngon"),
    "capability": _phrases(
        "la ai", "lam duoc gi", "lam duoc nhung gi", "lam gi duoc", "biet lam gi",
        "co the lam gi", "giup gi", "giup duoc gi", "giup duoc nhung gi", "ho tro gi",
        "ho tro duoc gi", "ho tro nhung gi", "help", "tro giup", "huong dan",
    ),
    "greeting": _phrases("xin chao", "chao", "hello", "hi", "hey", "alo", "helo"),
    "chitchat": _phrases(
        "khoe khong", "khoe ko", "the nao", "ten gi", "ten la gi", "vui khong", "buon",
        "chan qua", "met qua", "de thuong", "dang yeu", "gioi qua", "gioi ghe", "tuyet voi",
        "hay qua", "an com chua", "dang lam gi", "ke chuyen", "noi chuyen", "tro chuyen",
        "haha", "hihi", "hehe", "yeu ban",
    ),
}
_DOMAIN_WORDS = _phrases(
    "phim", "ve", "ghe", "suat", "lich", "gia", "chieu", "combo", "bap", "dat", "huy", "hoan",
    "khuyen mai", "uu dai", "giam gia", "thanh vien", "diem", "thanh toan", "ma ve", "ma qr",
    "qr", "imax", "vip", "sweetbox", "dien vien", "dao dien", "the loai", "review", "danh gia",
    "trailer", "tien", "bao nhieu", "may gio", "o dau", "mo cua", "hotline", "lien he",
    "dia chi", "tai khoan", "dang nhap", "mat khau", "email", "phong", "rap nao",
)
# Words that carry no request on their own ("ok", "dạ", "vâng ạ", "bot ơi").
_FILLER_ONLY = re.compile(
    r"(?<!\w)(?:a|ah|nhe|nha|ban|bot|cinembot|cinem|minh|em|anh|chi|ad|admin|oi|qua|"
    r"ok|oke|okay|okie|vang|da|u|uh|um|uhm|roi|duoc|hiu|hic)(?!\w)"
)


# --- Off-topic prices ---------------------------------------------------------
# "Giá vàng/xăng/iPhone hôm nay?" contains "giá" and "hôm nay" but is not about
# tickets. The word right after "giá" decides: ticket questions follow it with a
# cinema word, a time, an audience or a question word ("giá vé", "giá hôm nay",
# "giá cho học sinh", "giá bao nhiêu"); anything else is another product.
_CINEMA_ANCHORS = _phrases(
    "ve", "ghe", "suat", "phim", "phong", "rap", "vip", "imax", "standard", "sweetbox",
    "2d", "3d", "4dx", "ghe doi", "combo", "bap", "lich chieu", "cinem",
)
_PRICE_NEXT_OK = frozenset("""
    bao la the nao sao vay nhu nhe a nhieu hom ngay toi sang trua chieu dem mai nay cuoi
    thu chu cn le tet cho o tai cua hien bay gio luc khi truoc sau re cao thap mac dat
    tre hoc sinh nguoi thanh member khach moi tien khoang tam tu ap chung co uu giam
    khuyen tot goc niem yet khac online mot hai cap doi thuong dinh tri
    ve ghe suat phong phim vip imax standard sweetbox xem rap combo bap
""".split())
_PRICE_TOKEN = re.compile(r"(?<!\w)gia(?: (\w+))?(?!\w)")
_EXCHANGE_RATE = _phrases("ty gia")


def _off_topic_price(folded: str) -> bool:
    """True for a price question about something other than tickets."""

    text = _REVIEW_WORDS.sub(" ", folded)
    if _CINEMA_ANCHORS.search(text):
        return False
    if _EXCHANGE_RATE.search(text):
        return True
    for match in _PRICE_TOKEN.finditer(text):
        following = match.group(1)
        if following and not following[0].isdigit() and following not in _PRICE_NEXT_OK:
            return True
    return False


def small_talk_kind(question: str) -> str | None:
    """Return ack/thanks/bye/capability/greeting/chitchat/off_topic, or ``None`` for a real question."""

    if not question.strip():
        return None
    folded = " ".join(re.sub(r"[^\w\s]", " ", fold(normalize_question(question))).split())
    if _off_topic_price(folded):
        return "off_topic"
    if len(question.split()) > _SMALL_TALK_MAX_WORDS:
        return None
    if not folded:
        return "ack"
    if _DOMAIN_WORDS.search(folded):
        return None
    if not _FILLER_ONLY.sub(" ", folded).split():
        return "ack"
    for kind, pattern in _SMALL_TALK_MARKERS.items():
        if pattern.search(folded):
            return kind
    return None


def _rule_intent(folded: str, has_movie: bool = False) -> tuple[str | None, tuple[str, ...]]:
    """Apply rules in a fixed priority order; return (intent, ambiguities).

    Order: unsupported F&B -> seats -> showtimes -> comparison/explanation/policy
    -> movie list (no specific movie) -> movie info (duration, rating, ...)
    -> exact price.  The first match wins, so an ambiguity flag never overrides
    a confident rule.
    """

    # "đánh giá" (review) contains "giá" (price): remove it before price checks.
    price_text = _REVIEW_WORDS.sub(" ", folded)
    if _FNB.search(folded) and _FNB_PRICE.search(price_text):
        return "CLARIFICATION", ("unsupported_fnb_price",)
    if _SEATS.search(folded) or (_SEAT_WORD.search(folded) and _STILL_LEFT.search(folded)):
        return "SEAT_AVAILABILITY", ()
    if _SHOWTIMES.search(folded):
        return "SHOWTIMES", ()
    if _COMPARISON.search(folded) or _EXPLANATION.search(folded) or _POLICY.search(folded):
        return "STATIC_RAG", ()
    if not has_movie and _MOVIE_LIST.search(folded):
        return MOVIE_LIST, ()
    if _movie_attr(folded):
        return "STATIC_RAG", ()
    live_cue = _LIVE_CUE.search(price_text)
    if (_PRICE_EXACT.search(price_text)
            or (live_cue and (_HOW_MUCH.search(price_text) or _PRICE_WORD.search(price_text)))):
        return "DYNAMIC_PRICE", ()
    if _HOW_MUCH.search(folded):
        return None, ("price_or_duration_or_rating",)
    return None, ()


def _dot(left: Vector, right: Vector) -> float:
    return max(-1.0, min(1.0, sum(value * right.get(key, 0.0) for key, value in left.items()))) if left and right else 0.0


TitleProvider = Callable[[], Iterable[tuple[int, str]]]


class IntentRouter:
    """Classify questions with prioritized rules, then cached prototype vectors.

    ``movie_titles`` is an optional callable returning ``(movie_id, title)``
    pairs; titles are cached for ``config.ROUTER_TITLE_TTL_SECONDS``.  If it is
    missing or fails, the regex fallback in ``_extract_movie`` is used.
    """

    def __init__(self, movie_titles: TitleProvider | None = None):
        self._prototype_vectors: dict[str, list[Vector]] | None = None
        self._title_provider = movie_titles
        self._titles: list[tuple[int, str]] = []
        self._titles_loaded_at: float | None = None

    def _known_titles(self) -> list[tuple[int, str]]:
        if self._title_provider is None:
            return []
        now = _clock.monotonic()
        if self._titles_loaded_at is not None and now - self._titles_loaded_at < config.ROUTER_TITLE_TTL_SECONDS:
            return self._titles
        try:
            self._titles = [(int(movie_id), str(title)) for movie_id, title in self._title_provider()
                            if title]
        except Exception:  # noqa: BLE001 - titles are an optimisation; routing must not fail
            self._titles = []
        self._titles_loaded_at = now
        return self._titles

    def _semantic_scores(self, query: Vector, embedder: SentenceTransformerEmbedder | None) -> dict[str, float]:
        if embedder is None:
            return {}
        if self._prototype_vectors is None:
            try:
                self._prototype_vectors = {
                    # Question-to-question similarity is symmetric, so E5
                    # expects the "query: " prefix on both sides.
                    intent: embedder.encode(sentences, task_type="RETRIEVAL_QUERY")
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

    def _classify_atomic(self, question: str, query: Vector | None,
                         embedder: SentenceTransformerEmbedder | None,
                         entities: dict[str, Any] | None = None) -> RouterDecision:
        text = normalize_question(question)
        folded = fold(text)
        if entities is None:
            entities = extract_entities(question, self._known_titles())
        has_movie = bool(entities.get("movie") or entities.get("movie_id"))
        intent, ambiguities = _rule_intent(folded, has_movie)
        if intent == "CLARIFICATION":
            return RouterDecision(intent, 0.0, entities=entities, ambiguities=ambiguities)
        if intent is not None:
            confidence = STATIC_CONFIDENCE if intent == "STATIC_RAG" else LIVE_CONFIDENCE
            # Missing slots (movie, time, seat type...) are reported by the live
            # orchestrator, which knows what each Backend lookup needs.
            return RouterDecision(intent, confidence, entities=entities)
        if ambiguities:
            # A bare "bao nhiêu" is safer to ask back than to guess semantically.
            return RouterDecision("CLARIFICATION", 0.0, entities=entities, ambiguities=ambiguities)
        semantic_terms = _phrases("phim", "ve", "gia", "suat", "ghe", "cho", "chieu",
                                  "lich", "toi", "hom", "ngay")
        use_semantic = query is not None and len(folded.split()) >= 3 and semantic_terms.search(folded)
        semantic = self._semantic_scores(query, embedder) if use_semantic else {}
        ranked = sorted(((score, name) for name, score in semantic.items() if score), reverse=True)
        if ranked:
            best_score, best_intent = ranked[0]
            second_score = ranked[1][0] if len(ranked) > 1 else 0.0
            if best_score >= config.ROUTER_MIN_CONFIDENCE and best_score - second_score >= config.ROUTER_MIN_MARGIN:
                return RouterDecision(best_intent, best_score, entities=entities)
            return RouterDecision("STATIC_RAG", best_score, entities=entities)
        return RouterDecision("STATIC_RAG", 0.0, entities=entities)

    def classify(self, question: str, query: Vector | None = None,
                 embedder: SentenceTransformerEmbedder | None = None,
                 history: Iterable[str] | None = None) -> RouterDecision:
        """Classify ``question``; ``history`` holds the user's earlier questions, oldest first."""

        if not question.strip():
            raise ValueError("Câu hỏi không được để trống.")
        kind = small_talk_kind(question)
        if kind:
            # Checked first: "cảm ơn" after a showtime question must not
            # inherit the earlier intent.
            return RouterDecision(OTHER, 1.0, entities={"other_kind": kind})
        decision = self._classify_current(question, query, embedder)
        previous = [item for item in (history or ()) if isinstance(item, str) and item.strip()]
        if previous:
            decision = self._apply_history(question, decision, previous[-MAX_HISTORY_TURNS:])
        return decision

    def _apply_history(self, question: str, decision: RouterDecision,
                       history: list[str]) -> RouterDecision:
        """Resolve a follow-up question against the user's earlier questions.

        * Inherit the movie (and date, time, room, seat) from the latest earlier
          question that named one, when this question names no movie.
        * Inherit the earlier intent when this question has no rule of its own
          and reads as a follow-up ("còn thứ 7 thì sao?").
        """

        folded = fold(normalize_question(question))
        entities = dict(decision.entities)
        follow_up = bool(_FOLLOW_UP.search(folded))
        titles = self._known_titles()
        earlier = [(item, extract_entities(item, titles)) for item in reversed(history)]
        inherited: list[str] = []

        intent, confidence = decision.intent, decision.confidence
        undecided = (intent == "CLARIFICATION" and "price_or_duration_or_rating" in decision.ambiguities) \
            or (intent == "STATIC_RAG" and confidence < 0.9)
        if undecided and follow_up:
            for item, item_entities in earlier:
                previous = self._classify_current(item, None, None, entities=item_entities)
                if previous.intent in (*LIVE_INTENTS, MOVIE_LIST) or (
                        previous.intent == "STATIC_RAG" and item_entities.get("movie_attr")):
                    intent, confidence = previous.intent, previous.confidence
                    if not entities.get("movie_attr") and item_entities.get("movie_attr"):
                        entities["movie_attr"] = item_entities["movie_attr"]
                        inherited.append("movie_attr")
                    break

        # Policy questions ("quên mang vé thì sao?") must not pick up a movie.
        explicit_ref = bool(_MOVIE_REF.search(folded) or _SHOWTIME_REF.search(folded))
        # "Giá ghế VIP phòng IMAX tối nay?" names its own room: a general price
        # question, not a price for the movie talked about before.
        general_price = intent == "DYNAMIC_PRICE" and bool(entities.get("room_type")) and not explicit_ref
        needs_movie = ((intent in LIVE_INTENTS and not general_price) or entities.get("movie_attr")
                       or explicit_ref)
        if intent != MOVIE_LIST and needs_movie and not (entities.get("movie") or entities.get("movie_id")):
            for _item, item_entities in earlier:
                if item_entities.get("movie") or item_entities.get("movie_id"):
                    entities["movie"], entities["movie_id"] = item_entities["movie"], item_entities["movie_id"]
                    inherited.append("movie")
                    if intent in LIVE_INTENTS:
                        for key in ("date", "time", "room_type", "seat_type", "showtime_id"):
                            if not entities.get(key) and item_entities.get(key):
                                entities[key] = item_entities[key]
                                inherited.append(key)
                    break

        if not inherited and intent == decision.intent:
            return decision
        entities["inherited"] = tuple(inherited)
        if intent == "STATIC_RAG":
            hints = []
            if "movie" in inherited and entities.get("movie"):
                hints.append(f"phim {entities['movie']}")
            if "movie_attr" in inherited:
                hints.append({"duration": "thời lượng", "rating": "điểm đánh giá"}.get(
                    entities["movie_attr"], "thông tin phim"))
            # Extra words for the retrieval query only; the answer uses the real question.
            entities["search_hint"] = " ".join(hints)
        ambiguities = () if intent != "CLARIFICATION" else decision.ambiguities
        return RouterDecision(intent, max(confidence, 0.9) if intent != decision.intent else confidence,
                              entities=entities, sub_intents=decision.sub_intents,
                              ambiguities=ambiguities)

    def _classify_current(self, question: str, query: Vector | None,
                          embedder: SentenceTransformerEmbedder | None,
                          entities: dict[str, Any] | None = None) -> RouterDecision:
        text = normalize_question(question)
        if entities is None:
            entities = extract_entities(question, self._known_titles())
        clauses = self._split_clauses(text)
        if clauses:
            clause_decisions = [self._classify_atomic(clause, None, None, entities=entities)
                                for clause in clauses]
            intents = []
            for decision in clause_decisions:
                if decision.intent in ATOMIC_INTENTS and decision.confidence >= 0.9 and decision.intent not in intents:
                    intents.append(decision.intent)
            if len(intents) >= 2:
                static_clauses = [clause for clause, decision in zip(clauses, clause_decisions)
                                  if decision.intent == "STATIC_RAG" and decision.confidence >= 0.9]
                if static_clauses:
                    # Retrieval for the static part searches with its own clause
                    # ("có được hoàn vé không"), not the movie/showtime words.
                    entities = {**entities, "static_query": " ".join(static_clauses)}
                return RouterDecision("MIXED", min((d.confidence for d in clause_decisions), default=0.0),
                                      entities=entities, sub_intents=tuple(intents))
        return self._classify_atomic(question, query, embedder, entities=entities)


def clarification_text(decision: RouterDecision) -> str:
    if "unsupported_fnb_price" in decision.ambiguities:
        return "Mình chưa hỗ trợ tra cứu giá bắp nước trong CinemBot. Bạn muốn hỏi về giá vé phim nào không?"
    if "price_or_duration_or_rating" in decision.ambiguities:
        return "Bạn muốn hỏi giá vé, thời lượng hay điểm đánh giá của phim?"
    return "Mình cần thêm thông tin để xử lý câu hỏi này."
