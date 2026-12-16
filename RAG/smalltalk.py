"""Replies for OTHER messages (greetings, thanks, chit-chat, anything off-topic).

The router sends clear small talk to OTHER (``router.small_talk_kind``), and
the pipeline sends static questions whose retrieval finds nothing there too.
Gemini answers them with ``OTHER_SYSTEM_PROMPT`` and no retrieval context. The
canned replies here are used for bare acknowledgements ("ok", "dạ") and
whenever Gemini fails or its reply looks like it states facts.
"""

import re

from . import config

GREETING_REPLY = "Xin chào! Mình là CinemBot, trợ lý của rạp Cinem. " + config.HELP_HINT
THANKS_REPLY = "Không có gì ạ! Bạn cần hỏi thêm gì về phim hay vé thì cứ nhắn mình nhé."
ACK_REPLY = "Dạ, bạn cần hỏi thêm gì về phim hay vé thì cứ nhắn mình nhé."
BYE_REPLY = "Tạm biệt bạn, chúc bạn xem phim vui vẻ!"
OFF_TOPIC_REPLY = "Xin lỗi, mình chỉ hỗ trợ các câu hỏi về phim và vé tại rạp Cinem thôi. " + config.HELP_HINT
CAPABILITY_REPLY = (
    "Mình là CinemBot, trợ lý của rạp Cinem. Mình có thể giúp bạn:\n"
    "- Xem phim đang chiếu, sắp chiếu và gợi ý phim theo thể loại, đánh giá\n"
    "- Tra lịch chiếu và ghế còn trống của từng suất\n"
    "- Báo giá vé theo phòng, loại ghế và đối tượng\n"
    "- Giải đáp chính sách đặt vé, đổi/hoàn vé và ưu đãi"
)

_CANNED = {
    "ack": ACK_REPLY,
    "thanks": THANKS_REPLY,
    "bye": BYE_REPLY,
    "capability": CAPABILITY_REPLY,
    "greeting": GREETING_REPLY,
    "chitchat": GREETING_REPLY,
    # Questions about other products or prices ("giá vàng hôm nay").
    "off_topic": OFF_TOPIC_REPLY,
    # Unclassified message with nothing found in the knowledge base.
    "unmatched": config.NO_EVIDENCE,
}
# Kinds answered by the canned text only: a model call adds nothing to "ok".
CANNED_ONLY = frozenset({"ack"})

_MAX_REPLY_CHARS = 500
# Digits mean prices, times, dates or phone numbers; brackets mean citations;
# links are never part of a small-talk reply.
_FACT_LIKE = re.compile(r"\d|\[|\]|https?://|www\.", re.IGNORECASE)


def canned_reply(kind: str) -> str:
    """Fallback text for an OTHER message of the given kind."""

    return _CANNED.get(kind, GREETING_REPLY)


def is_safe_reply(answer: str) -> bool:
    """Reject a Gemini reply that is empty, too long or looks like it states facts."""

    if not isinstance(answer, str):
        return False
    text = answer.strip()
    return bool(text) and len(text) <= _MAX_REPLY_CHARS and not _FACT_LIKE.search(text)
