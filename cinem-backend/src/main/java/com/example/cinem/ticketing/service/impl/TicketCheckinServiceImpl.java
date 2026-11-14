package com.example.cinem.ticketing.service.impl;

import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.ticketing.dto.CheckinOutcome;
import com.example.cinem.ticketing.dto.CheckinResultDTO;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.Ticket;
import com.example.cinem.ticketing.repository.BookingOrderRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.TicketCheckinService;
import com.example.cinem.ticketing.service.TicketSecurityService;
import com.example.cinem.ticketing.service.TicketSecurityService.DecodedTicketQr;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * UC15 gate check-in. Order of checks: QR authenticity, ticket existence, QR/ticket match,
 * ticket state, showtime state, payment, admission window. The ticket row is locked
 * for the whole transaction so concurrent scans of the same ticket admit at most once.
 */
@Service
public class TicketCheckinServiceImpl implements TicketCheckinService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm dd/MM");
    private static final String METHOD_QR = "QR";
    private static final String METHOD_MANUAL = "MANUAL";
    private static final String AUDIT_ENTITY = "tickets";

    private final TicketRepository ticketRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final FnbOrderRepository fnbOrderRepository;
    private final UserRepository userRepository;
    private final TicketSecurityService ticketSecurityService;
    private final AuditLogWriter auditLogWriter;
    private final Duration earlyWindow;
    private final Duration lateWindow;

    /** Not constructor-injected; tests replace it to control "now". */
    private Clock clock = Clock.systemUTC();

    public TicketCheckinServiceImpl(
            TicketRepository ticketRepository,
            BookingOrderRepository bookingOrderRepository,
            FnbOrderRepository fnbOrderRepository,
            UserRepository userRepository,
            TicketSecurityService ticketSecurityService,
            AuditLogWriter auditLogWriter,
            @Value("${cinem.checkin.early-minutes:30}") long earlyMinutes,
            @Value("${cinem.checkin.late-minutes:20}") long lateMinutes) {
        this.ticketRepository = ticketRepository;
        this.bookingOrderRepository = bookingOrderRepository;
        this.fnbOrderRepository = fnbOrderRepository;
        this.userRepository = userRepository;
        this.ticketSecurityService = ticketSecurityService;
        this.auditLogWriter = auditLogWriter;
        this.earlyWindow = Duration.ofMinutes(earlyMinutes);
        this.lateWindow = Duration.ofMinutes(lateMinutes);
    }

    @Override
    @Transactional
    public CheckinResultDTO checkInByQr(String qrPayload, String gateId, Long staffId) {
        DecodedTicketQr decoded = ticketSecurityService.decodeQrPayload(qrPayload);
        if (decoded == null || !decoded.isValid()) {
            return deny(CheckinOutcome.INVALID_QR, null, METHOD_QR, gateId, staffId);
        }

        Optional<Ticket> found = ticketRepository.findByTicketUuidForUpdate(decoded.ticketUuid());
        if (found.isEmpty()) {
            return deny(CheckinOutcome.NOT_FOUND, null, METHOD_QR, gateId, staffId);
        }

        Ticket ticket = found.get();
        boolean matchesTicket = ticket.getShowtime().getId().equals(decoded.showtimeId())
                && ticket.getSeatCode().trim().equalsIgnoreCase(decoded.seatCode());
        if (!matchesTicket) {
            return deny(CheckinOutcome.INVALID_QR, null, METHOD_QR, gateId, staffId);
        }

        return admitIfAllowed(ticket, METHOD_QR, gateId, staffId);
    }

    @Override
    @Transactional
    public CheckinResultDTO checkInByCode(String ticketCode, String gateId, Long staffId) {
        String normalized = ticketCode == null ? "" : ticketCode.trim().toUpperCase(Locale.ROOT);
        Optional<Ticket> found = normalized.isEmpty()
                ? Optional.empty()
                : ticketRepository.findByTicketCodeForUpdate(normalized);
        if (found.isEmpty()) {
            return deny(CheckinOutcome.NOT_FOUND, null, METHOD_MANUAL, gateId, staffId);
        }
        return admitIfAllowed(found.get(), METHOD_MANUAL, gateId, staffId);
    }

    private CheckinResultDTO admitIfAllowed(Ticket ticket, String method, String gateId, Long staffId) {
        Showtime showtime = ticket.getShowtime();
        Optional<BookingOrder> order = bookingOrderRepository.findById(ticket.getBookingOrderId());

        if ("CHECKED_IN".equals(ticket.getStatus())) {
            return deny(CheckinOutcome.ALREADY_USED, CheckinOutcome.ALREADY_USED.getDefaultMessage(),
                    ticket, order.orElse(null), method, gateId, staffId,
                    ticket.getCheckedInAt(), staffName(ticket.getCheckedInBy()));
        }
        if (!"ISSUED".equals(ticket.getStatus())) {
            return deny(CheckinOutcome.TICKET_CANCELLED, ticket, order.orElse(null), method, gateId, staffId);
        }
        if ("CANCELLED".equals(showtime.getStatus())) {
            return deny(CheckinOutcome.SHOWTIME_CANCELLED, ticket, order.orElse(null), method, gateId, staffId);
        }
        if (order.isEmpty() || !"PAID".equals(order.get().getStatus())) {
            return deny(CheckinOutcome.ORDER_NOT_PAID, ticket, order.orElse(null), method, gateId, staffId);
        }

        Instant now = Instant.now(clock);
        Instant opensAt = showtime.getStartTime().minus(earlyWindow);
        Instant closesAt = showtime.getStartTime().plus(lateWindow);
        if (now.isBefore(opensAt)) {
            String message = "Chưa tới giờ soát vé. Cửa mở lúc " + formatVietnamTime(opensAt) + ".";
            return deny(CheckinOutcome.TOO_EARLY, message, ticket, order.get(), method, gateId, staffId, null, null);
        }
        if (now.isAfter(closesAt)) {
            String message = "Đã quá giờ soát vé. Cửa đóng lúc " + formatVietnamTime(closesAt) + ".";
            return deny(CheckinOutcome.TOO_LATE, message, ticket, order.get(), method, gateId, staffId, null, null);
        }

        ticket.setStatus("CHECKED_IN");
        ticket.setCheckedInAt(now);
        ticket.setCheckedInBy(staffId);
        ticket.setGateId(blankToNull(gateId));
        ticketRepository.save(ticket);

        audit("TICKET_CHECKIN", CheckinOutcome.ADMITTED, ticket, method, gateId, staffId);
        Optional<FnbOrder> fnbOrder = fnbOrderRepository.findByBookingOrderId(order.get().getId());
        return new CheckinResultDTO(
                CheckinOutcome.ADMITTED,
                true,
                CheckinOutcome.ADMITTED.getDefaultMessage(),
                method,
                ticketInfo(ticket, order.get()),
                fnbLines(fnbOrder),
                fnbPickupInfo(fnbOrder),
                now,
                staffName(staffId));
    }

    private CheckinResultDTO deny(CheckinOutcome outcome, Ticket ticket, String method, String gateId, Long staffId) {
        return deny(outcome, outcome.getDefaultMessage(), ticket, null, method, gateId, staffId, null, null);
    }

    private CheckinResultDTO deny(CheckinOutcome outcome, Ticket ticket, BookingOrder order,
                                  String method, String gateId, Long staffId) {
        return deny(outcome, outcome.getDefaultMessage(), ticket, order, method, gateId, staffId, null, null);
    }

    private CheckinResultDTO deny(CheckinOutcome outcome, String message, Ticket ticket, BookingOrder order,
                                  String method, String gateId, Long staffId,
                                  Instant previousCheckedInAt, String previousStaffName) {
        audit("TICKET_CHECKIN_DENIED", outcome, ticket, method, gateId, staffId);
        CheckinResultDTO.TicketInfo info = ticket == null ? null : ticketInfo(ticket, order);
        // Handover is independent of admission (UC16 R6), so the F&B state is reported on denials too.
        Optional<FnbOrder> fnbOrder = order == null
                ? Optional.empty()
                : fnbOrderRepository.findByBookingOrderId(order.getId());
        return new CheckinResultDTO(outcome, false, message, method, info, fnbLines(fnbOrder),
                fnbPickupInfo(fnbOrder), previousCheckedInAt, previousStaffName);
    }

    private void audit(String action, CheckinOutcome outcome, Ticket ticket, String method,
                       String gateId, Long staffId) {
        String entityId = ticket == null ? null : ticket.getTicketUuid().toString();
        String summary = "outcome=" + outcome + ", method=" + method
                + ", gate=" + (blankToNull(gateId) == null ? "-" : gateId.trim());
        auditLogWriter.record(staffId, action, AUDIT_ENTITY, entityId, summary);
    }

    private CheckinResultDTO.TicketInfo ticketInfo(Ticket ticket, BookingOrder order) {
        Showtime showtime = ticket.getShowtime();
        return new CheckinResultDTO.TicketInfo(
                ticket.getTicketUuid(),
                ticket.getTicketCode(),
                order == null ? null : order.getOrderCode(),
                ticket.getSeatCode(),
                ticket.getSeat() != null ? ticket.getSeat().getSeatType() : "STANDARD",
                showtime.getMovie().getTitle(),
                showtime.getMovie().getPosterUrl(),
                showtime.getRoom().getName(),
                showtime.getRoom().getRoomType(),
                showtime.getStartTime(),
                order == null ? null : customerName(order));
    }

    private List<CheckinResultDTO.FnbLine> fnbLines(Optional<FnbOrder> fnbOrder) {
        return fnbOrder
                .map(o -> o.getOrderLines().stream()
                        .map(line -> new CheckinResultDTO.FnbLine(line.getFnbItem().getItemName(), line.getQuantity()))
                        .toList())
                .orElse(List.of());
    }

    private CheckinResultDTO.FnbPickupInfo fnbPickupInfo(Optional<FnbOrder> fnbOrder) {
        return fnbOrder
                .map(o -> new CheckinResultDTO.FnbPickupInfo(
                        o.getPosReceiptCode(),
                        o.getFulfillmentStatus(),
                        o.getFulfilledAt(),
                        o.getStaff() == null ? null : o.getStaff().getFullName()))
                .orElse(null);
    }

    private String customerName(BookingOrder order) {
        if (order.getUserId() != null) {
            Optional<String> name = userRepository.findById(order.getUserId()).map(User::getFullName);
            if (name.isPresent()) {
                return name.get();
            }
        }
        return order.getGuestEmail();
    }

    private String staffName(Long staffId) {
        if (staffId == null) {
            return null;
        }
        return userRepository.findById(staffId).map(User::getFullName).orElse(null);
    }

    private static String formatVietnamTime(Instant instant) {
        return TIME_FORMAT.format(instant.atZone(VIETNAM_ZONE));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
