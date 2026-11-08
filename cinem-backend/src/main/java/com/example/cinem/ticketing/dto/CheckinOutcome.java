package com.example.cinem.ticketing.dto;

/**
 * Result of a gate check-in attempt (UC15). Every business outcome is returned
 * with HTTP 200 so the scanner UI can branch on this code instead of parsing messages.
 */
public enum CheckinOutcome {
    ADMITTED(true, "Vé hợp lệ. Mời khách vào phòng chiếu."),
    ALREADY_USED(false, "Vé đã được sử dụng."),
    TOO_EARLY(false, "Chưa tới giờ soát vé cho suất chiếu này."),
    TOO_LATE(false, "Đã quá giờ soát vé cho suất chiếu này."),
    INVALID_QR(false, "Mã QR không hợp lệ hoặc đã bị chỉnh sửa."),
    NOT_FOUND(false, "Không tìm thấy vé."),
    TICKET_CANCELLED(false, "Vé đã bị hủy hoặc hết hạn."),
    SHOWTIME_CANCELLED(false, "Suất chiếu đã bị hủy."),
    ORDER_NOT_PAID(false, "Đơn đặt vé chưa được thanh toán.");

    private final boolean admitted;
    private final String defaultMessage;

    CheckinOutcome(boolean admitted, String defaultMessage) {
        this.admitted = admitted;
        this.defaultMessage = defaultMessage;
    }

    public boolean isAdmitted() {
        return admitted;
    }

    public String getDefaultMessage() {
        return defaultMessage;
    }
}
