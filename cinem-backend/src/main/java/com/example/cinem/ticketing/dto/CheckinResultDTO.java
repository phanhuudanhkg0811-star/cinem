package com.example.cinem.ticketing.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Response of a check-in attempt. {@code ticket} is null when the ticket could not be
 * identified (forged QR, unknown code). {@code checkedInAt}/{@code checkedInByName}
 * describe the admission on success, or the earlier admission for ALREADY_USED.
 */
public record CheckinResultDTO(
        CheckinOutcome outcome,
        boolean admitted,
        String message,
        String method,
        TicketInfo ticket,
        List<FnbLine> fnbLines,
        FnbPickupInfo fnbOrder,
        Instant checkedInAt,
        String checkedInByName
) {
    public record TicketInfo(
            UUID ticketUuid,
            String ticketCode,
            String orderCode,
            String seatCode,
            String seatType,
            String movieTitle,
            String posterUrl,
            String roomName,
            String roomType,
            Instant startTime,
            String customerName
    ) {}

    public record FnbLine(String itemName, Integer quantity) {}

    /** Handover state of the booking's pre-ordered F&B; the whole object is null when there is no combo. */
    public record FnbPickupInfo(
            String receiptCode,
            String fulfillmentStatus,
            Instant fulfilledAt,
            String fulfilledByName
    ) {}
}
