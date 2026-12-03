"""Convert backend pricing tables into retrieval documents.

The generator mirrors the pricing contract used by the Spring Backend.  It
does not calculate a final ticket price and it never calls an external API.
"""

from datetime import date, time
from typing import Any

from .documents import Document


BASE_PRICE_QUERY = """
    SELECT id, room_type, seat_type, amount, updated_at
    FROM pricing_base_matrix
    ORDER BY room_type, seat_type, id
"""

RULE_QUERY = """
    SELECT id, rule_name, rule_type, adjustment_type, adjustment_value,
           start_time, end_time, days_of_week, holiday_dates, customer_type,
           room_types, seat_types, effective_from, effective_to, priority,
           is_active, updated_at
    FROM pricing_rules
    WHERE is_active = TRUE
    ORDER BY priority DESC, id
"""

ROOM_LABELS = {
    "ROOM_2D": "Phòng 2D",
    "ROOM_3D": "Phòng 3D",
    "ROOM_IMAX": "Phòng IMAX",
}

SEAT_LABELS = {
    "STANDARD": "Standard",
    "VIP": "VIP",
    "SWEETBOX": "Sweetbox",
}

CUSTOMER_LABELS = {
    "STUDENT": "Học sinh, sinh viên",
    "SENIOR": "Người cao tuổi",
    "MEMBER": "Thành viên",
}

WEEKDAY_LABELS = {
    "1": "Thứ 2",
    "2": "Thứ 3",
    "3": "Thứ 4",
    "4": "Thứ 5",
    "5": "Thứ 6",
    "6": "Thứ 7",
    "7": "Chủ nhật",
}


def _value(row: Any, name: str, default: Any = None) -> Any:
    """Read both psycopg dict rows and mapping-like test rows."""
    try:
        return row[name]
    except (KeyError, TypeError, IndexError):
        return getattr(row, name, default)


def _format_amount(value: Any) -> str:
    return f"{int(value):,}".replace(",", ".") + " đồng"


def _format_time(value: Any) -> str:
    if isinstance(value, time):
        return value.strftime("%H:%M")
    text = str(value or "")
    return text[:5] if text else "Không xác định"


def _format_date(value: Any) -> str:
    if isinstance(value, date):
        return value.isoformat()
    return str(value or "Không xác định")


def _date_value(value: Any) -> date | None:
    if isinstance(value, date):
        return value
    if value:
        return date.fromisoformat(str(value)[:10])
    return None


def _values(value: Any) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        return [item.strip() for item in value.split(",") if item.strip()]
    return [str(item).strip() for item in value if str(item).strip()]


def _sort_values(values: list[str], numeric: bool = False) -> list[str]:
    if numeric:
        return sorted(values, key=lambda item: int(item) if item.isdigit() else item)
    return sorted(values)


def _scope(value: Any, labels: dict[str, str], label: str) -> str:
    values = _sort_values(_values(value))
    if not values:
        return f"Tất cả {label} (Backend coi danh sách rỗng là áp dụng cho mọi giá trị)"
    return ", ".join(f"{labels.get(item, item)} ({item})" for item in values)


def _rule_condition(row: Any) -> str:
    rule_type = _value(row, "rule_type")
    if rule_type == "TIME_SLOT":
        return (
            f"Khung giờ: {_format_time(_value(row, 'start_time'))} - "
            f"{_format_time(_value(row, 'end_time'))}; bắt đầu được tính, "
            "thời điểm kết thúc không được tính"
        )
    if rule_type == "DAY_OF_WEEK":
        days = _sort_values(_values(_value(row, "days_of_week")), numeric=True)
        labels = ", ".join(WEEKDAY_LABELS.get(day, day) for day in days)
        return f"Ngày trong tuần: {labels or 'Không xác định'} (mã {', '.join(days)})"
    if rule_type == "HOLIDAY":
        dates = _sort_values(_values(_value(row, "holiday_dates")))
        return f"Ngày lễ: {', '.join(dates) or 'Không xác định'}"
    if rule_type == "CUSTOMER_TYPE":
        customer = str(_value(row, "customer_type") or "Không xác định")
        return f"Loại khách hàng: {CUSTOMER_LABELS.get(customer, customer)} ({customer})"
    return f"Loại điều kiện: {rule_type or 'Không xác định'}"


def _effective_state(row: Any, as_of: date) -> str:
    effective_from = _date_value(_value(row, "effective_from"))
    effective_to = _date_value(_value(row, "effective_to"))
    if effective_from and as_of < effective_from:
        return f"CHƯA CÓ HIỆU LỰC tại ngày {as_of.isoformat()}"
    if effective_to and as_of > effective_to:
        return f"ĐÃ HẾT HIỆU LỰC tại ngày {as_of.isoformat()}"
    return f"ĐANG TRONG KHOẢNG HIỆU LỰC tại ngày {as_of.isoformat()}"


def generate_pricing_base_documents(cursor) -> list[Document]:
    """Create one Document for every pricing_base_matrix row."""
    cursor.execute(BASE_PRICE_QUERY)
    documents = []
    for row in cursor.fetchall():
        room_type = str(_value(row, "room_type"))
        seat_type = str(_value(row, "seat_type"))
        text = (
            "Loại dữ liệu: Giá cơ sở\n"
            f"Loại phòng: {ROOM_LABELS.get(room_type, room_type)} ({room_type})\n"
            f"Loại ghế: {SEAT_LABELS.get(seat_type, seat_type)} ({seat_type})\n"
            f"Giá cơ sở: {_format_amount(_value(row, 'amount'))}\n\n"
            "Đây là giá trong bảng giá cơ sở của Backend, trước khi áp dụng "
            "phụ thu, giảm giá hoặc quy tắc theo thời điểm. Trong lúc báo giá "
            "suất chiếu, Backend dùng giá STANDARD của phòng làm mốc và cộng "
            "chênh lệch của loại ghế từ bảng này vào base_price của suất chiếu."
        )
        documents.append(Document(text, f"database:pricing_base_matrix/{_value(row, 'id')}"))
    return documents


def generate_pricing_rule_documents(cursor, as_of: date | None = None) -> list[Document]:
    """Create one Document for every active pricing rule.

    Backend loads active rules and evaluates effective dates against the
    booking/showtime date.  Future rules are retained with an explicit status
    so a future booking question can still find them; expired rules are
    excluded because they cannot match a current booking date.
    """
    cursor.execute(RULE_QUERY)
    check_date = as_of or date.today()
    documents = []
    for row in cursor.fetchall():
        # Keep the invariant even when a cursor adapter/mock does not enforce
        # the SQL WHERE clause itself.
        if not _value(row, "is_active", False):
            continue
        effective_to = _date_value(_value(row, "effective_to"))
        if effective_to and effective_to < check_date:
            continue
        rule_type = str(_value(row, "rule_type"))
        adjustment_type = str(_value(row, "adjustment_type"))
        adjustment_value = _value(row, "adjustment_value")
        if adjustment_type == "PERCENT":
            adjustment = f"{adjustment_value}%"
            adjustment_label = "Phần trăm"
        else:
            adjustment = _format_amount(adjustment_value)
            adjustment_label = "Cố định"
        operation = "Giảm giá" if rule_type == "CUSTOMER_TYPE" else "Phụ thu"
        effective_from = _format_date(_value(row, "effective_from"))
        effective_to = _value(row, "effective_to")
        effective_range = f"Từ {effective_from}"
        if effective_to:
            effective_range += f" đến {_format_date(effective_to)}"
        else:
            effective_range += " (không có ngày kết thúc)"
        text = (
            "Loại dữ liệu: Quy tắc giá\n"
            f"Tên quy tắc: {_value(row, 'rule_name')}\n"
            f"Nhóm điều kiện: {rule_type}\n"
            f"Loại điều chỉnh: {operation} - {adjustment_label} ({adjustment_type})\n"
            f"Giá trị điều chỉnh: {adjustment}\n"
            f"Điều kiện áp dụng: {_rule_condition(row)}\n"
            f"Phạm vi phòng: {_scope(_value(row, 'room_types'), ROOM_LABELS, 'loại phòng')}\n"
            f"Phạm vi ghế: {_scope(_value(row, 'seat_types'), SEAT_LABELS, 'loại ghế')}\n"
            f"Thời gian hiệu lực: {effective_range}\n"
            f"Trạng thái Backend: ACTIVE (is_active = TRUE)\n"
            f"Trạng thái theo ngày ingest: {_effective_state(row, check_date)}\n"
            f"Độ ưu tiên: {_value(row, 'priority')}\n\n"
            "Backend chỉ chọn một rule khớp có priority cao nhất trong cùng nhóm "
            "điều kiện; nếu bằng priority thì chọn id nhỏ hơn. Rule CUSTOMER_TYPE "
            "là giảm giá, các nhóm còn lại là phụ thu. Rule FIXED cộng/trừ một "
            "số tiền, còn rule PERCENT tính trên cùng subtotal trước khi cộng/trừ "
            "các rule khác (không tính phần trăm lũy kế). Giá cuối cùng được làm "
            "tròn đến 1.000 đồng và không thấp hơn 0 đồng."
        )
        documents.append(Document(text, f"database:pricing_rules/{_value(row, 'id')}"))
    return documents


def load_pricing_documents(cursor, as_of: date | None = None) -> list[Document]:
    """Load base prices and current active pricing rules as RAG Documents."""
    return generate_pricing_base_documents(cursor) + generate_pricing_rule_documents(cursor, as_of)
