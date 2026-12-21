package com.example.cinem.pos.service.impl;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.pos.dto.FnbLookupRequest;
import com.example.cinem.pos.dto.FnbPickupDTO;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.pos.service.StaffFnbService;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.Ticket;
import com.example.cinem.ticketing.repository.BookingOrderRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.TicketSecurityService;
import com.example.cinem.ticketing.service.TicketSecurityService.DecodedTicketQr;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * UC16 F&B handover. Stock is NOT touched here: it was already deducted when the order was paid.
 * The fnb_orders row is locked while confirming so an order is handed over at most once.
 */
@Service
public class StaffFnbServiceImpl implements StaffFnbService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm dd/MM");
    private static final String PENDING = "PENDING";
    private static final String FULFILLED = "FULFILLED";
    private static final String CANCELLED = "CANCELLED";
    private static final String SOURCE_BOOKING = "BOOKING";
    private static final String SOURCE_STANDALONE = "STANDALONE";
    private static final String AUDIT_ACTION = "FNB_HANDOVER_CONFIRMED";
    private static final String AUDIT_ENTITY = "fnb_orders";
    private static final int MAX_LIMIT = 100;

    private final FnbOrderRepository fnbOrderRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketSecurityService ticketSecurityService;
    private final AuditLogWriter auditLogWriter;

    /** Not constructor-injected; tests replace it to control "now". */
    private Clock clock = Clock.systemUTC();

    public StaffFnbServiceImpl(
            FnbOrderRepository fnbOrderRepository,
            BookingOrderRepository bookingOrderRepository,
            TicketRepository ticketRepository,
            UserRepository userRepository,
            TicketSecurityService ticketSecurityService,
            AuditLogWriter auditLogWriter) {
        this.fnbOrderRepository = fnbOrderRepository;
        this.bookingOrderRepository = bookingOrderRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.ticketSecurityService = ticketSecurityService;
        this.auditLogWriter = auditLogWriter;
    }

    @Override
    @Transactional(readOnly = true)
    public FnbPickupDTO lookup(FnbLookupRequest request) {
        boolean hasQr = request != null && request.qrPayload() != null && !request.qrPayload().isBlank();
        boolean hasCode = request != null && request.code() != null && !request.code().isBlank();
        if (hasQr == hasCode) {
            throw new BadRequestException("Vui lòng cung cấp đúng một trong hai: mã QR hoặc mã đơn/mã vé.");
        }

        FnbOrder order = hasQr ? findByQr(request.qrPayload()) : findByCode(request.code());
        return toDto(order);
    }

    @Override
    @Transactional
    public FnbPickupDTO fulfill(String receiptCode, Long staffId) {
        String normalized = normalize(receiptCode);
        FnbOrder order = fnbOrderRepository.findByPosReceiptCodeForUpdate(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn bắp nước với mã: " + normalized));

        if (CANCELLED.equals(order.getFulfillmentStatus())) {
            throw new ConflictException("Đơn bắp nước đã bị hủy, không thể giao.");
        }
        if (FULFILLED.equals(order.getFulfillmentStatus())) {
            throw new ConflictException(alreadyHandedOverMessage(order));
        }
        if (order.getBookingOrderId() != null) {
            boolean paid = bookingOrderRepository.findById(order.getBookingOrderId())
                    .map(b -> "PAID".equals(b.getStatus()))
                    .orElse(false);
            if (!paid) {
                throw new BadRequestException("Đơn đặt vé chưa được thanh toán, không thể giao bắp nước.");
            }
        }

        User staff = staffId == null ? null : userRepository.findById(staffId).orElse(null);
        order.setFulfillmentStatus(FULFILLED);
        order.setStaff(staff);
        order.setFulfilledAt(Instant.now(clock));
        fnbOrderRepository.save(order);

        auditLogWriter.record(staffId, AUDIT_ACTION, AUDIT_ENTITY, order.getPosReceiptCode(),
                "source=" + (order.getBookingOrderId() != null ? SOURCE_BOOKING : SOURCE_STANDALONE));
        return toDto(order);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<FnbPickupDTO> listOrders(String status, LocalDate from, LocalDate to, String keyword,
                                                 int page, int limit) {
        String normalizedStatus = status == null || status.isBlank() ? "ALL" : status.trim().toUpperCase(Locale.ROOT);
        if (!Set.of("ALL", PENDING, FULFILLED, CANCELLED).contains(normalizedStatus)) {
            throw new BadRequestException("Trạng thái không hợp lệ. Chỉ chấp nhận ALL, PENDING, FULFILLED hoặc CANCELLED.");
        }
        if (from != null && to != null && from.isAfter(to)) {
            throw new BadRequestException("Khoảng ngày không hợp lệ: ngày bắt đầu phải trước ngày kết thúc.");
        }
        if (page < 1 || limit < 1 || limit > MAX_LIMIT) {
            throw new BadRequestException("Tham số phân trang không hợp lệ (page >= 1, 1 <= limit <= " + MAX_LIMIT + ").");
        }

        Instant fromInstant = from == null ? null : from.atStartOfDay(VIETNAM_ZONE).toInstant();
        Instant toExclusive = to == null ? null : to.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();
        String q = keyword == null ? null : keyword.trim();

        Specification<FnbOrder> spec = historySpec(normalizedStatus, fromInstant, toExclusive, q);
        Page<FnbOrder> result = fnbOrderRepository.findAll(spec,
                PageRequest.of(page - 1, limit, Sort.by(Sort.Direction.DESC, "createdAt", "id")));
        return PageResponse.of(toDtos(result.getContent()), result);
    }

    private Specification<FnbOrder> historySpec(String status, Instant from, Instant toExclusive, String q) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (!"ALL".equals(status)) {
                predicates.add(cb.equal(root.get("fulfillmentStatus"), status));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<Instant>get("createdAt"), from));
            }
            if (toExclusive != null) {
                predicates.add(cb.lessThan(root.<Instant>get("createdAt"), toExclusive));
            }
            if (q != null && !q.isEmpty()) {
                String like = "%" + q.toLowerCase(Locale.ROOT) + "%";
                Join<Object, Object> user = root.join("user", JoinType.LEFT);
                Subquery<Long> bookingIds = query.subquery(Long.class);
                Root<BookingOrder> booking = bookingIds.from(BookingOrder.class);
                bookingIds.select(booking.<Long>get("id"))
                        .where(cb.like(cb.lower(booking.<String>get("orderCode")), like));
                predicates.add(cb.or(
                        cb.like(cb.lower(root.<String>get("posReceiptCode")), like),
                        cb.like(cb.lower(root.<String>get("guestName")), like),
                        cb.like(cb.lower(root.<String>get("guestPhone")), like),
                        cb.like(cb.lower(user.<String>get("fullName")), like),
                        root.<Long>get("bookingOrderId").in(bookingIds)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    // ---- lookup resolution ----

    private FnbOrder findByQr(String qrPayload) {
        DecodedTicketQr decoded = ticketSecurityService.decodeQrPayload(qrPayload.trim());
        if (decoded == null || !decoded.isValid()) {
            throw new BadRequestException("Mã QR không hợp lệ.");
        }
        Ticket ticket = ticketRepository.findByTicketUuid(decoded.ticketUuid())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy vé tương ứng với mã QR."));
        boolean matchesTicket = ticket.getShowtime().getId().equals(decoded.showtimeId())
                && ticket.getSeatCode().trim().equalsIgnoreCase(decoded.seatCode());
        if (!matchesTicket) {
            throw new BadRequestException("Mã QR không hợp lệ.");
        }
        return findByBookingOrderId(ticket.getBookingOrderId());
    }

    private FnbOrder findByCode(String rawCode) {
        String code = normalize(rawCode);
        if (code.startsWith("FNB-")) {
            return fnbOrderRepository.findByPosReceiptCode(code)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn bắp nước với mã: " + code));
        }
        if (code.startsWith("TCK-")) {
            Ticket ticket = ticketRepository.findByTicketCode(code)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy vé với mã: " + code));
            return findByBookingOrderId(ticket.getBookingOrderId());
        }
        if (code.startsWith("CNM-")) {
            BookingOrder booking = bookingOrderRepository.findByOrderCode(code)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt vé với mã: " + code));
            return findByBookingOrderId(booking.getId());
        }
        throw new BadRequestException("Mã không hợp lệ. Chấp nhận mã bắp nước (FNB-), mã vé (TCK-) hoặc mã đơn (CNM-).");
    }

    private FnbOrder findByBookingOrderId(Long bookingOrderId) {
        return fnbOrderRepository.findByBookingOrderId(bookingOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn đặt vé này không có combo bắp nước."));
    }

    // ---- mapping ----

    private FnbPickupDTO toDto(FnbOrder order) {
        return toDtos(List.of(order)).get(0);
    }

    /** Maps a batch, loading booking orders and tickets once for the whole batch. */
    private List<FnbPickupDTO> toDtos(List<FnbOrder> orders) {
        Set<Long> bookingIds = orders.stream()
                .map(FnbOrder::getBookingOrderId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, BookingOrder> bookings = new HashMap<>();
        Map<Long, List<String>> ticketCodes = new HashMap<>();
        if (!bookingIds.isEmpty()) {
            bookingOrderRepository.findAllById(bookingIds).forEach(b -> bookings.put(b.getId(), b));
            for (Ticket t : ticketRepository.findByBookingOrderIdIn(bookingIds)) {
                ticketCodes.computeIfAbsent(t.getBookingOrderId(), k -> new ArrayList<>()).add(t.getTicketCode());
            }
        }
        return orders.stream()
                .map(o -> {
                    Long bookingId = o.getBookingOrderId();
                    return toDto(o,
                            bookingId == null ? null : bookings.get(bookingId),
                            bookingId == null ? List.<String>of() : ticketCodes.getOrDefault(bookingId, List.of()));
                })
                .toList();
    }

    private FnbPickupDTO toDto(FnbOrder order, BookingOrder booking, List<String> ticketCodes) {
        boolean isBooking = order.getBookingOrderId() != null;
        Showtime showtime = booking == null ? null : booking.getShowtime();

        List<FnbPickupDTO.Item> items = order.getOrderLines().stream()
                .map(l -> new FnbPickupDTO.Item(l.getFnbItem().getItemName(), l.getQuantity(), l.getSubtotalPrice()))
                .toList();

        return new FnbPickupDTO(
                order.getId(),
                order.getPosReceiptCode(),
                isBooking ? SOURCE_BOOKING : SOURCE_STANDALONE,
                booking == null ? null : booking.getOrderCode(),
                ticketCodes,
                showtime == null ? null : showtime.getMovie().getTitle(),
                showtime == null ? null : showtime.getRoom().getName(),
                showtime == null ? null : showtime.getStartTime(),
                customerName(order, booking),
                customerPhone(order, booking),
                items,
                order.getTotalAmount(),
                order.getPaymentMethod(),
                order.getFulfillmentStatus(),
                order.getCreatedAt(),
                order.getFulfilledAt(),
                order.getStaff() == null ? null : order.getStaff().getFullName());
    }

    private String customerName(FnbOrder order, BookingOrder booking) {
        if (order.getUser() != null && order.getUser().getFullName() != null) {
            return order.getUser().getFullName();
        }
        if (order.getGuestName() != null && !order.getGuestName().isBlank()) {
            return order.getGuestName();
        }
        if (booking != null) {
            if (booking.getUserId() != null) {
                String name = userRepository.findById(booking.getUserId()).map(User::getFullName).orElse(null);
                if (name != null) {
                    return name;
                }
            }
            return booking.getGuestEmail();
        }
        return null;
    }

    private String customerPhone(FnbOrder order, BookingOrder booking) {
        if (order.getGuestPhone() != null && !order.getGuestPhone().isBlank()) {
            return order.getGuestPhone();
        }
        if (order.getUser() != null && order.getUser().getPhoneNumber() != null) {
            return order.getUser().getPhoneNumber();
        }
        return booking == null ? null : booking.getGuestPhone();
    }

    private String alreadyHandedOverMessage(FnbOrder order) {
        String time = order.getFulfilledAt() == null
                ? "-"
                : TIME_FORMAT.format(order.getFulfilledAt().atZone(VIETNAM_ZONE));
        String staffName = order.getStaff() == null ? "-" : order.getStaff().getFullName();
        return "Đơn bắp nước đã được giao lúc " + time + " bởi " + staffName + ".";
    }

    private static String normalize(String code) {
        return code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
    }
}
