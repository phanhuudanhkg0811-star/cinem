package com.example.cinem.ticketing.service.impl;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.engagement.service.LoyaltyService;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.notification.dto.BookingTicketEmail;
import com.example.cinem.pos.entity.Coupon;
import com.example.cinem.pos.entity.CouponRedemption;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.pos.repository.CouponRedemptionRepository;
import com.example.cinem.pos.repository.CouponRepository;
import com.example.cinem.pos.repository.FnbItemRepository;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.pos.service.CouponPolicyHelper;
import com.example.cinem.revenue.service.PriceQuote;
import com.example.cinem.revenue.service.PricingCalculationService;
import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;
import com.example.cinem.ticketing.dto.MyBookingOrderSummaryDTO;
import com.example.cinem.ticketing.dto.TicketDetailResponseDTO;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.PaymentTransaction;
import com.example.cinem.ticketing.entity.Ticket;
import com.example.cinem.ticketing.repository.BookingOrderRepository;
import com.example.cinem.ticketing.repository.PaymentTransactionRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.BookingService;
import com.example.cinem.ticketing.service.SeatLockService;
import com.example.cinem.ticketing.service.TicketSecurityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingServiceImpl implements BookingService {

    private final ShowtimeRepository showtimeRepository;
    private final PhysicalSeatRepository physicalSeatRepository;
    private final TicketRepository ticketRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final UserRepository userRepository;
    private final FnbItemRepository fnbItemRepository;
    private final FnbOrderRepository fnbOrderRepository;
    private final SeatLockService seatLockService;
    private final TicketSecurityService ticketSecurityService;
    private final LoyaltyService loyaltyService;
    private final CouponRepository couponRepository;
    private final CouponRedemptionRepository couponRedemptionRepository;
    private final PricingCalculationService pricingCalculationService;
    private final ApplicationEventPublisher events;
    private final PaymentTransactionRepository paymentTransactionRepository;

    @Override
    @Transactional
    public BookingOrderResponse createBooking(CreateBookingRequest request, Long userId) {
        log.info("Processing direct booking for showtimeId={}, seatCount={}, userId={}",
                request.showtimeId(), request.seatIds().size(), userId);
        return createBookingInternal(request, userId, "PAID", false);
    }

    @Override
    @Transactional
    public BookingOrderResponse initiatePendingBooking(CreateBookingRequest request, Long userId) {
        log.info("Initiating pending booking for showtimeId={}, seatCount={}, userId={}, clientToken={}",
                request.showtimeId(), request.seatIds().size(), userId, request.clientToken());
        return createBookingInternal(request, userId, "PENDING_PAYMENT", true);
    }

    private BookingOrderResponse createBookingInternal(CreateBookingRequest request, Long userId,
            String initialStatus, boolean requireActiveSeatHold) {
        Showtime showtime = showtimeRepository.findByIdWithDetails(request.showtimeId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy suất chiếu với ID: " + request.showtimeId()));

        ScreeningRoom room = showtime.getRoom();
        int basePrice = (showtime.getBasePrice() != null) ? showtime.getBasePrice() : 90000;

        // 1. Anti double-booking validation (PostgreSQL)
        Set<Long> alreadyBookedSeatIds = ticketRepository.findBookedSeatIdsByShowtimeId(showtime.getId());
        List<PhysicalSeat> seats = physicalSeatRepository.findAllById(request.seatIds());
        if (seats.size() != request.seatIds().size()) {
            throw new BadRequestException("Một số ghế yêu cầu không tồn tại trong hệ thống.");
        }

        for (PhysicalSeat seat : seats) {
            if (!seat.getRoom().getId().equals(room.getId())) {
                throw new BadRequestException("Ghế " + seat.getSeatCode() + " không thuộc phòng chiếu này.");
            }
            if (alreadyBookedSeatIds.contains(seat.getId())) {
                throw new ConflictException(
                        "Ghế " + seat.getSeatCode() + " vừa được khách hàng khác đặt mua. Vui lòng chọn ghế khác.");
            }
        }

        // 1.1 Kiểm tra quyền sở hữu Lock trên Redis (B011):
        // - Online checkout (PENDING_PAYMENT) bắt buộc ghế phải đang được chính clientToken giữ chỗ.
        // - Direct staff booking (PAID) vẫn chặn nếu ghế đang bị khách hàng khác giữ.
        Map<Long, String> activeLocks = seatLockService.getActiveLocks(showtime.getId());
        String clientToken = request.clientToken();
        for (PhysicalSeat seat : seats) {
            String lockHolder = activeLocks.get(seat.getId());
            if (lockHolder == null) {
                if (requireActiveSeatHold) {
                    throw new ConflictException(
                            "Phiên giữ ghế " + seat.getSeatCode()
                                    + " đã hết hạn hoặc ghế chưa được giữ chỗ. Vui lòng chọn lại ghế trước khi thanh toán.");
                }
            } else if (clientToken == null || clientToken.isBlank() || !clientToken.equals(lockHolder)) {
                throw new ConflictException(
                        "Ghế " + seat.getSeatCode() + " đang được khách hàng khác giữ chỗ. Vui lòng chọn ghế khác.");
            }
        }

        // 2. Calculate seat total & individual prices
        int seatSubtotal = 0;
        Map<String, PriceQuote> quotes = pricingCalculationService.quoteSeatTypes(
                room.getRoomType(),
                basePrice,
                showtime.getStartTime(),
                seats.stream().map(PhysicalSeat::getSeatType).distinct().toList(),
                null);
        Map<Long, PriceQuote> seatQuotes = new HashMap<>();
        for (PhysicalSeat seat : seats) {
            PriceQuote quote = quotes.get(seat.getSeatType().toUpperCase(Locale.ROOT));
            seatQuotes.put(seat.getId(), quote);
            seatSubtotal += quote.finalPrice();
        }

        // 3. Customer Info (Member or Guest)
        String customerName = request.guestName();
        String customerEmail = request.guestEmail();
        String customerPhone = request.guestPhone();

        if (userId != null) {
            User user = userRepository.findById(userId).orElse(null);
            if (user != null) {
                customerName = user.getFullName();
                customerEmail = user.getEmail();
                customerPhone = user.getPhoneNumber();
            }
        }

        // 4. Process F&B (if requested): aggregate duplicate IDs, validate stock, and deduct with @Version optimistic lock (B007)
        int fnbSubtotal = 0;
        List<BookingOrderResponse.BookingFnbLineDTO> fnbLineDTOs = new ArrayList<>();
        List<FnbItem> fnbItemsToOrder = new ArrayList<>();
        Map<Long, Integer> fnbQuantities = new LinkedHashMap<>();

        if (request.fnbItems() != null && !request.fnbItems().isEmpty()) {
            for (var itemReq : request.fnbItems()) {
                if (itemReq != null && itemReq.fnbItemId() != null
                        && itemReq.quantity() != null && itemReq.quantity() > 0) {
                    fnbQuantities.merge(itemReq.fnbItemId(), itemReq.quantity(), Integer::sum);
                }
            }

            for (Map.Entry<Long, Integer> entry : fnbQuantities.entrySet()) {
                Long fnbItemId = entry.getKey();
                int qty = entry.getValue();
                FnbItem fnbItem = fnbItemRepository.findById(fnbItemId)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Không tìm thấy món bắp nước với ID: " + fnbItemId));

                if (!Boolean.TRUE.equals(fnbItem.getIsAvailable())) {
                    throw new ConflictException(
                            "Món '" + fnbItem.getItemName() + "' hiện tạm ngưng phục vụ.");
                }

                int availableStock = fnbItem.getStockQuantity() != null ? fnbItem.getStockQuantity() : 0;
                if (availableStock < qty) {
                    throw new ConflictException(
                            "Món '" + fnbItem.getItemName() + "' chỉ còn " + availableStock
                                    + " phần trong kho (yêu cầu " + qty + ").");
                }

                fnbItem.setStockQuantity(availableStock - qty);
                fnbItemRepository.saveAndFlush(fnbItem);

                int lineTotal = fnbItem.getUnitPrice() * qty;
                fnbSubtotal += lineTotal;
                fnbItemsToOrder.add(fnbItem);
                fnbLineDTOs.add(new BookingOrderResponse.BookingFnbLineDTO(
                        fnbItem.getId(),
                        fnbItem.getItemName(),
                        qty,
                        fnbItem.getUnitPrice(),
                        lineTotal));
            }
        }

        // 5. Generate unique Order Code
        String dateStr = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String orderCode = "CNM-" + dateStr + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        int subtotal = seatSubtotal + fnbSubtotal;
        int discountAmount = 0;
        String appliedCouponCode = null;

        // Apply coupon code if provided (requires authenticated account & 1 redemption per user)
        if (request.couponCode() != null && !request.couponCode().isBlank()) {
            if (userId == null) {
                throw new BadRequestException(CouponPolicyHelper.MSG_LOGIN_REQUIRED);
            }

            String couponCode = request.couponCode().trim().toUpperCase();
            Coupon coupon = couponRepository.findByCodeIgnoreCase(couponCode)
                    .or(() -> couponRepository.findByCodeIgnoreCaseAndIsActiveTrue(couponCode))
                    .orElseThrow(() -> new BadRequestException(
                            "Mã giảm giá '" + couponCode + "' không tồn tại hoặc đã hết hiệu lực."));

            discountAmount = CouponPolicyHelper.validateAndComputeDiscount(
                    coupon,
                    subtotal,
                    CouponPolicyHelper.CHANNEL_WEB_BOOKING,
                    userId,
                    Instant.now());

            if (coupon.getId() != null) {
                if (couponRedemptionRepository.existsByCouponIdAndUserId(coupon.getId(), userId)) {
                    throw new ConflictException(CouponPolicyHelper.alreadyRedeemedMessage(coupon.getCode()));
                }

                int updated = couponRepository.incrementUsedCountAtomically(coupon.getId());
                if (updated == 0 && coupon.getUsageLimit() != null) {
                    throw new ConflictException("Mã khuyến mãi '" + couponCode + "' đã hết lượt sử dụng.");
                }

                try {
                    couponRedemptionRepository.saveAndFlush(CouponRedemption.builder()
                            .couponId(coupon.getId())
                            .userId(userId)
                            .orderType(CouponRedemption.ORDER_TYPE_BOOKING)
                            .orderCode(orderCode)
                            .build());
                } catch (DataIntegrityViolationException ex) {
                    throw new ConflictException(CouponPolicyHelper.alreadyRedeemedMessage(coupon.getCode()));
                }
            }
            appliedCouponCode = coupon.getCode();
        }

        int totalAmount = Math.max(0, subtotal - discountAmount);

        // 6. Save BookingOrder with initial status
        BookingOrder bookingOrder = BookingOrder.builder()
                .orderCode(orderCode)
                .userId(userId)
                .showtime(showtime)
                .seatSubtotal(seatSubtotal)
                .fnbSubtotal(fnbSubtotal)
                .discountAmount(discountAmount)
                .couponCode(appliedCouponCode)
                .totalAmount(totalAmount)
                .status(initialStatus)
                .guestEmail(customerEmail)
                .guestPhone(customerPhone)
                .build();

        bookingOrder = bookingOrderRepository.saveAndFlush(bookingOrder);

        // 7. Create Tickets with status ISSUED (protects physical seats in DB)
        List<BookingOrderResponse.TicketDetailDTO> ticketDTOs = new ArrayList<>();

        for (PhysicalSeat seat : seats) {
            UUID ticketUuid = UUID.randomUUID();
            String ticketCode = "TCK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            TicketSecurityService.HmacQrResult qrResult = ticketSecurityService.generateQrPayload(
                    ticketUuid, showtime.getId(), seat.getSeatCode());

            Ticket ticket = Ticket.builder()
                    .ticketUuid(ticketUuid)
                    .ticketCode(ticketCode)
                    .bookingOrderId(bookingOrder.getId())
                    .showtime(showtime)
                    .seat(seat)
                    .seatCode(seat.getSeatCode())
                    .unitPrice(seatQuotes.get(seat.getId()).finalPrice())
                    .priceBreakdown(seatQuotes.get(seat.getId()).snapshot())
                    .qrPayload(qrResult.qrPayload())
                    .hmacSignature(qrResult.hmacSignature())
                    .status("ISSUED")
                    .build();

            ticket = ticketRepository.save(ticket);
            bookingOrder.getTickets().add(ticket);

            ticketDTOs.add(new BookingOrderResponse.TicketDetailDTO(
                    ticket.getTicketUuid(),
                    ticket.getTicketCode(),
                    seat.getId(),
                    seat.getSeatCode(),
                    seat.getSeatType(),
                    ticket.getUnitPrice(),
                    ticket.getQrPayload(),
                    ticket.getStatus()));
        }

        // 8. Create FnbOrder (PENDING status)
        if (!fnbItemsToOrder.isEmpty()) {
            String fnbReceiptCode = "FNB-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            FnbOrder fnbOrder = FnbOrder.builder()
                    .posReceiptCode(fnbReceiptCode)
                    .bookingOrderId(bookingOrder.getId())
                    .user(userId != null ? userRepository.findById(userId).orElse(null) : null)
                    .guestName(customerName)
                    .guestEmail(customerEmail)
                    .guestPhone(customerPhone)
                    .totalAmount(fnbSubtotal)
                    .paymentMethod(sanitizeFnbPaymentMethod(request.paymentMethod()))
                    .fulfillmentStatus("PENDING")
                    .build();

            for (FnbItem fnbItem : fnbItemsToOrder) {
                int qty = fnbQuantities.get(fnbItem.getId());
                FnbOrderLine line = FnbOrderLine.builder()
                        .fnbOrder(fnbOrder)
                        .fnbItem(fnbItem)
                        .quantity(qty)
                        .subtotalPrice(fnbItem.getUnitPrice() * qty)
                        .build();
                fnbOrder.getOrderLines().add(line);
            }
            fnbOrderRepository.save(fnbOrder);
        }

        // If PAID right away (direct walk-in or legacy booking)
        if ("PAID".equalsIgnoreCase(initialStatus)) {
            seatLockService.releaseLocksForBooking(showtime.getId(), request.seatIds());

            if (userId != null && totalAmount > 0) {
                try {
                    loyaltyService.accumulatePoints(userId, bookingOrder.getId(), orderCode, totalAmount);
                } catch (Exception ex) {
                    log.warn("Failed to accumulate loyalty points for user {}: {}", userId, ex.getMessage());
                }
            }

            publishTicketEmail(bookingOrder, bookingOrder.getTickets());
        }

        log.info("Booking order processed: orderCode={}, totalAmount={}, status={}", orderCode, totalAmount,
                initialStatus);

        return new BookingOrderResponse(
                bookingOrder.getId(),
                bookingOrder.getOrderCode(),
                showtime.getId(),
                showtime.getMovie().getTitle(),
                showtime.getMovie().getPosterUrl(),
                room.getName(),
                room.getRoomType(),
                showtime.getStartTime() != null ? showtime.getStartTime().toString() : Instant.now().toString(),
                bookingOrder.getSeatSubtotal(),
                bookingOrder.getFnbSubtotal(),
                bookingOrder.getDiscountAmount(),
                bookingOrder.getTotalAmount(),
                bookingOrder.getStatus(),
                customerName,
                customerEmail,
                customerPhone,
                request.paymentMethod() != null ? request.paymentMethod() : "VNPAY",
                ticketDTOs,
                fnbLineDTOs,
                bookingOrder.getCreatedAt() != null ? bookingOrder.getCreatedAt() : Instant.now());
    }

    @Override
    @Transactional
    public BookingOrderResponse completePaidBooking(String orderCode, String transactionId, String paymentChannel,
            String gatewayResponse) {
        log.info("Completing paid booking: orderCode={}, txnId={}, channel={}", orderCode, transactionId,
                paymentChannel);
        BookingOrder bookingOrder = bookingOrderRepository.findByOrderCodeForUpdate(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt vé với mã: " + orderCode));

        if ("PAID".equalsIgnoreCase(bookingOrder.getStatus())) {
            log.info("Booking {} is already marked as PAID. Returning existing record.", orderCode);
            return buildBookingOrderResponse(bookingOrder);
        }

        if ("PAYMENT_FAILED".equalsIgnoreCase(bookingOrder.getStatus())
                || "CANCELLED".equalsIgnoreCase(bookingOrder.getStatus())) {
            throw new ConflictException("Đơn đặt vé " + orderCode + " đã bị hủy hoặc hết hạn thanh toán.");
        }

        bookingOrder.setStatus("PAID");
        bookingOrder = bookingOrderRepository.saveAndFlush(bookingOrder);

        // Record Payment Transaction
        String channel = (paymentChannel != null && !paymentChannel.isBlank()) ? paymentChannel : "VNPAY";
        String txnRef = (transactionId != null && !transactionId.isBlank()) ? transactionId
                : ("TXN-" + UUID.randomUUID().toString().substring(0, 8));

        PaymentTransaction transaction = PaymentTransaction.builder()
                .bookingOrder(bookingOrder)
                .gatewayTxnRef(txnRef)
                .paymentChannel(channel)
                .amount(bookingOrder.getTotalAmount())
                .status("SUCCESS")
                .gatewayResponse(gatewayResponse)
                .build();
        paymentTransactionRepository.save(transaction);

        // Update F&B order payment method if present
        fnbOrderRepository.findByBookingOrderId(bookingOrder.getId()).ifPresent(fnb -> {
            fnb.setPaymentMethod(sanitizeFnbPaymentMethod(channel));
            fnbOrderRepository.save(fnb);
        });

        // Release Redis Seat Lock after booking is confirmed
        List<Ticket> tickets = ticketRepository.findByBookingOrderId(bookingOrder.getId());
        List<Long> seatIds = tickets.stream().map(t -> t.getSeat().getId()).toList();
        if (!seatIds.isEmpty()) {
            seatLockService.releaseLocksForBooking(bookingOrder.getShowtime().getId(), seatIds);
        }

        // Tích lũy 5% điểm thưởng thành viên Cinem Rewards (UC10)
        if (bookingOrder.getUserId() != null && bookingOrder.getTotalAmount() > 0) {
            try {
                loyaltyService.accumulatePoints(bookingOrder.getUserId(), bookingOrder.getId(), orderCode,
                        bookingOrder.getTotalAmount());
            } catch (Exception ex) {
                log.warn("Failed to accumulate loyalty points for user {}: {}", bookingOrder.getUserId(),
                        ex.getMessage());
            }
        }

        publishTicketEmail(bookingOrder, tickets);

        log.info("Booking completed successfully: orderCode={}, totalAmount={}", orderCode,
                bookingOrder.getTotalAmount());
        return buildBookingOrderResponse(bookingOrder);
    }

    private void publishTicketEmail(BookingOrder order, List<Ticket> tickets) {
        if (order.getGuestEmail() == null || order.getGuestEmail().isBlank()) return;
        Showtime showtime = order.getShowtime();
        Movie movie = showtime != null ? showtime.getMovie() : null;
        ScreeningRoom room = showtime != null ? showtime.getRoom() : null;
        BookingTicketEmail email = new BookingTicketEmail(
                order.getGuestEmail(),
                order.getOrderCode(),
                movie != null ? movie.getTitle() : "Phim Chiếu Rạp",
                room != null ? room.getName() : "Phòng Chiếu Tiêu Chuẩn",
                room != null ? room.getRoomType() : "2D",
                showtime != null ? showtime.getStartTime() : null,
                order.getTotalAmount(),
                tickets.stream()
                        .map(ticket -> new BookingTicketEmail.SeatTicket(
                                ticket.getSeatCode(), ticket.getTicketCode(), ticket.getUnitPrice()))
                        .toList());
        events.publishEvent(email);
    }

    @Override
    @Transactional
    public void markPaymentFailed(String orderCode, String reason, String transactionId, String paymentChannel,
            String gatewayResponse) {
        log.info("Marking booking payment failed: orderCode={}, reason={}, txnId={}", orderCode, reason, transactionId);
        BookingOrder bookingOrder = bookingOrderRepository.findByOrderCodeForUpdate(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt vé với mã: " + orderCode));

        if ("PAID".equalsIgnoreCase(bookingOrder.getStatus())
                || "PAYMENT_FAILED".equalsIgnoreCase(bookingOrder.getStatus())) {
            log.warn("Booking {} already finalized with status {}. Ignoring failed callback.",
                    orderCode, bookingOrder.getStatus());
            return;
        }

        bookingOrder.setStatus("PAYMENT_FAILED");
        bookingOrderRepository.save(bookingOrder);

        if (bookingOrder.getCouponCode() != null && !bookingOrder.getCouponCode().isBlank()) {
            couponRepository.releaseUsedCountAtomically(bookingOrder.getCouponCode());
            couponRedemptionRepository.deleteByOrderCode(bookingOrder.getOrderCode());
        }

        if (transactionId != null && !transactionId.isBlank()) {
            String channel = (paymentChannel != null && !paymentChannel.isBlank()) ? paymentChannel : "VNPAY";
            PaymentTransaction transaction = PaymentTransaction.builder()
                    .bookingOrder(bookingOrder)
                    .gatewayTxnRef(transactionId)
                    .paymentChannel(channel)
                    .amount(bookingOrder.getTotalAmount())
                    .status("FAILED")
                    .gatewayResponse(gatewayResponse != null ? gatewayResponse : "{\"reason\":\"" + reason + "\"}")
                    .build();
            paymentTransactionRepository.save(transaction);
        }

        // Delete tickets to free the database unique constraint
        // uk_showtime_physical_seat
        List<Ticket> tickets = ticketRepository.findByBookingOrderId(bookingOrder.getId());
        List<Long> seatIds = tickets.stream().map(t -> t.getSeat().getId()).toList();
        if (!tickets.isEmpty()) {
            ticketRepository.deleteAll(tickets);
            bookingOrder.getTickets().clear();
        }

        // Release Redis Seat Lock so seats are immediately available
        if (!seatIds.isEmpty()) {
            seatLockService.releaseLocksForBooking(bookingOrder.getShowtime().getId(), seatIds);
        }

        // Cancel F&B order and restore F&B stock if not already cancelled (B007)
        fnbOrderRepository.findByBookingOrderId(bookingOrder.getId()).ifPresent(fnb -> {
            if (!"CANCELLED".equalsIgnoreCase(fnb.getFulfillmentStatus())) {
                fnb.setFulfillmentStatus("CANCELLED");
                fnbOrderRepository.save(fnb);
                if (fnb.getOrderLines() != null) {
                    for (FnbOrderLine line : fnb.getOrderLines()) {
                        if (line.getFnbItem() != null && line.getFnbItem().getId() != null
                                && line.getQuantity() != null && line.getQuantity() > 0) {
                            fnbItemRepository.restoreStockAtomically(line.getFnbItem().getId(), line.getQuantity());
                        }
                    }
                }
            }
        });
    }

    @Override
    @Transactional(readOnly = true)
    public BookingOrderResponse getBookingByOrderCode(String orderCode) {
        BookingOrder bookingOrder = bookingOrderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt vé với mã: " + orderCode));
        return buildBookingOrderResponse(bookingOrder);
    }

    @Override
    @Transactional(readOnly = true)
    public BookingOrderResponse getBookingByOrderCodeAuthorized(
            String orderCode,
            Long currentUserId,
            String currentRole,
            String email,
            String phone) {
        BookingOrder bookingOrder = bookingOrderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt vé với mã: " + orderCode));

        boolean isPrivilegedRole = currentRole != null && (
                "ROLE_STAFF".equalsIgnoreCase(currentRole)
                        || "STAFF".equalsIgnoreCase(currentRole)
                        || "ROLE_ADMIN".equalsIgnoreCase(currentRole)
                        || "ADMIN".equalsIgnoreCase(currentRole)
                        || "ROLE_MANAGER".equalsIgnoreCase(currentRole)
                        || "MANAGER".equalsIgnoreCase(currentRole));
        boolean isOwner = currentUserId != null
                && bookingOrder.getUserId() != null
                && bookingOrder.getUserId().equals(currentUserId);

        if (!isPrivilegedRole && !isOwner) {
            String ownerEmail = bookingOrder.getGuestEmail();
            String ownerPhone = bookingOrder.getGuestPhone();
            if ((ownerEmail == null || ownerEmail.isBlank() || ownerPhone == null || ownerPhone.isBlank())
                    && bookingOrder.getUserId() != null) {
                User owner = userRepository.findById(bookingOrder.getUserId()).orElse(null);
                if (owner != null) {
                    if (ownerEmail == null || ownerEmail.isBlank()) ownerEmail = owner.getEmail();
                    if (ownerPhone == null || ownerPhone.isBlank()) ownerPhone = owner.getPhoneNumber();
                }
            }

            boolean emailMatches = email != null && !email.isBlank()
                    && ownerEmail != null && ownerEmail.trim().equalsIgnoreCase(email.trim());
            boolean phoneMatches = phone != null && !phone.isBlank()
                    && ownerPhone != null
                    && ownerPhone.replaceAll("\\s+", "").equals(phone.trim().replaceAll("\\s+", ""));

            if (!emailMatches && !phoneMatches) {
                throw new ForbiddenException(
                        "Bạn không có quyền xem đơn hàng này hoặc email/số điện thoại xác thực không khớp.");
            }
        }

        return buildBookingOrderResponse(bookingOrder);
    }

    private BookingOrderResponse buildBookingOrderResponse(BookingOrder bookingOrder) {
        Showtime showtime = bookingOrder.getShowtime();
        ScreeningRoom room = showtime.getRoom();

        String customerEmail = bookingOrder.getGuestEmail();
        String customerPhone = bookingOrder.getGuestPhone();
        String customerName = "Khách hàng";
        if (bookingOrder.getUserId() != null) {
            com.example.cinem.identity.entity.User user = userRepository.findById(bookingOrder.getUserId()).orElse(null);
            if (user != null) {
                customerName = user.getFullName();
                if (customerEmail == null || customerEmail.isBlank()) customerEmail = user.getEmail();
                if (customerPhone == null || customerPhone.isBlank()) customerPhone = user.getPhoneNumber();
            }
        }

        List<BookingOrderResponse.TicketDetailDTO> ticketDTOs = bookingOrder.getTickets().stream()
                .map(t -> new BookingOrderResponse.TicketDetailDTO(
                        t.getTicketUuid(),
                        t.getTicketCode(),
                        t.getSeat().getId(),
                        t.getSeatCode(),
                        t.getSeat().getSeatType(),
                        t.getUnitPrice(),
                        t.getQrPayload(),
                        t.getStatus()))
                .toList();

        List<BookingOrderResponse.BookingFnbLineDTO> fnbLineDTOs = new ArrayList<>();
        fnbOrderRepository.findByBookingOrderId(bookingOrder.getId()).ifPresent(fnbOrder -> {
            for (var line : fnbOrder.getOrderLines()) {
                fnbLineDTOs.add(new BookingOrderResponse.BookingFnbLineDTO(
                        line.getFnbItem() != null ? line.getFnbItem().getId() : null,
                        line.getFnbItem() != null ? line.getFnbItem().getItemName() : "Combo Bắp Nước",
                        line.getQuantity(),
                        line.getSubtotalPrice() / Math.max(1, line.getQuantity()),
                        line.getSubtotalPrice()
                ));
            }
        });

        return new BookingOrderResponse(
                bookingOrder.getId(),
                bookingOrder.getOrderCode(),
                showtime.getId(),
                showtime.getMovie().getTitle(),
                showtime.getMovie().getPosterUrl(),
                room.getName(),
                room.getRoomType(),
                showtime.getStartTime() != null ? showtime.getStartTime().toString() : Instant.now().toString(),
                bookingOrder.getSeatSubtotal(),
                bookingOrder.getFnbSubtotal(),
                bookingOrder.getDiscountAmount(),
                bookingOrder.getTotalAmount(),
                bookingOrder.getStatus(),
                customerName,
                customerEmail,
                customerPhone,
                "ONLINE",
                ticketDTOs,
                fnbLineDTOs,
                bookingOrder.getCreatedAt());
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<MyBookingOrderSummaryDTO> getMyOrders(Long userId, String status, int page, int limit) {
        int pageIndex = Math.max(0, page - 1);
        int pageSize = Math.max(1, limit);
        Pageable pageable = PageRequest.of(pageIndex, pageSize);

        Instant now = Instant.now();

        Page<BookingOrder> orderPage;
        if (status == null || status.isBlank() || status.equalsIgnoreCase("ALL")) {
            orderPage = bookingOrderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        } else if ("UPCOMING".equalsIgnoreCase(status.trim())) {
            orderPage = bookingOrderRepository.findUpcomingOrders(userId, now, pageable);
        } else if ("WATCHED".equalsIgnoreCase(status.trim())) {
            orderPage = bookingOrderRepository.findWatchedOrders(userId, now, pageable);
        } else {
            orderPage = bookingOrderRepository.findByUserIdAndStatusOrderByCreatedAtDesc(userId,
                    status.trim().toUpperCase(), pageable);
        }

        List<MyBookingOrderSummaryDTO> items = orderPage.getContent().stream().map(order -> {
            Showtime showtime = order.getShowtime();
            Movie movie = showtime.getMovie();

            String viewingStatus;
            if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
                viewingStatus = "CANCELLED";
            } else if (showtime.getStartTime() != null && !showtime.getStartTime().isAfter(now)) {
                viewingStatus = "WATCHED";
            } else {
                viewingStatus = "UPCOMING";
            }

            List<MyBookingOrderSummaryDTO.TicketInfo> ticketInfos = order.getTickets().stream()
                    .map(t -> new MyBookingOrderSummaryDTO.TicketInfo(
                            t.getTicketUuid(),
                            t.getTicketCode(),
                            t.getSeatCode(),
                            t.getSeat() != null ? t.getSeat().getSeatType() : "STANDARD",
                            t.getUnitPrice(),
                            t.getStatus(),
                            t.getQrPayload()))
                    .toList();

            String fnbSummary = fnbOrderRepository.findByBookingOrderId(order.getId())
                    .map(fnbOrder -> {
                        List<String> lineSummaries = fnbOrder.getOrderLines().stream()
                                .map(line -> line.getFnbItem().getItemName() + " x" + line.getQuantity())
                                .toList();
                        return String.join(", ", lineSummaries);
                    })
                    .orElse(null);

            String format = (movie.getFormats() != null && !movie.getFormats().isEmpty())
                    ? String.join(", ", movie.getFormats())
                    : "2D";

            MyBookingOrderSummaryDTO.MovieInfo movieInfo = new MyBookingOrderSummaryDTO.MovieInfo(
                    movie.getId(),
                    movie.getTitle(),
                    movie.getPosterUrl(),
                    movie.getAgeRating(),
                    movie.getDurationMinutes(),
                    format);

            MyBookingOrderSummaryDTO.ShowtimeInfo showtimeInfo = new MyBookingOrderSummaryDTO.ShowtimeInfo(
                    showtime.getId(),
                    showtime.getRoom().getName(),
                    showtime.getRoom().getRoomType(),
                    showtime.getStartTime(),
                    showtime.getEndTime());

            return new MyBookingOrderSummaryDTO(
                    order.getId(),
                    order.getOrderCode(),
                    order.getStatus(),
                    order.getTotalAmount(),
                    order.getCreatedAt(),
                    movieInfo,
                    showtimeInfo,
                    ticketInfos,
                    fnbSummary,
                    viewingStatus);
        }).toList();

        return PageResponse.of(items, orderPage);
    }

    @Override
    @Transactional(readOnly = true)
    public TicketDetailResponseDTO getTicketDetail(UUID ticketUuid, Long currentUserId, String currentRole) {
        Ticket ticket = ticketRepository.findByTicketUuid(ticketUuid)
                .orElseThrow(
                        () -> new ResourceNotFoundException("Không tìm thấy thông tin vé với UUID: " + ticketUuid));

        BookingOrder bookingOrder = bookingOrderRepository.findById(ticket.getBookingOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt vé tương ứng."));

        // Authorization check: Customer can only view their own tickets.
        // Staff/Admin/Manager can view all.
        boolean isStaffOrAdmin = currentRole != null && (currentRole.equalsIgnoreCase("ROLE_ADMIN") ||
                currentRole.equalsIgnoreCase("ADMIN") ||
                currentRole.equalsIgnoreCase("ROLE_STAFF") ||
                currentRole.equalsIgnoreCase("STAFF") ||
                currentRole.equalsIgnoreCase("ROLE_MANAGER") ||
                currentRole.equalsIgnoreCase("MANAGER"));

        if (!isStaffOrAdmin) {
            if (bookingOrder.getUserId() == null || !bookingOrder.getUserId().equals(currentUserId)) {
                throw new AccessDeniedException("Bạn không có quyền truy cập vào thông tin vé này.");
            }
        }

        Showtime showtime = ticket.getShowtime();
        Movie movie = showtime.getMovie();

        String format = (movie.getFormats() != null && !movie.getFormats().isEmpty())
                ? String.join(", ", movie.getFormats())
                : "2D";

        TicketDetailResponseDTO.MovieInfo movieInfo = new TicketDetailResponseDTO.MovieInfo(
                movie.getId(),
                movie.getTitle(),
                movie.getPosterUrl(),
                movie.getBackdropUrl(),
                movie.getAgeRating(),
                movie.getDurationMinutes(),
                format,
                movie.getLanguage(),
                movie.getSubtitle());

        TicketDetailResponseDTO.ShowtimeInfo showtimeInfo = new TicketDetailResponseDTO.ShowtimeInfo(
                showtime.getId(),
                showtime.getRoom().getName(),
                showtime.getRoom().getRoomType(),
                showtime.getStartTime(),
                showtime.getEndTime());

        List<TicketDetailResponseDTO.FnbLineInfo> fnbLines = fnbOrderRepository
                .findByBookingOrderId(bookingOrder.getId())
                .map(fnbOrder -> fnbOrder.getOrderLines().stream()
                        .map(line -> new TicketDetailResponseDTO.FnbLineInfo(
                                line.getFnbItem().getItemName(),
                                line.getQuantity(),
                                line.getFnbItem().getUnitPrice()))
                        .toList())
                .orElse(List.of());

        String customerName = bookingOrder.getGuestEmail();
        String customerPhone = bookingOrder.getGuestPhone();
        String customerEmail = bookingOrder.getGuestEmail();

        if (bookingOrder.getUserId() != null) {
            User user = userRepository.findById(bookingOrder.getUserId()).orElse(null);
            if (user != null) {
                customerName = user.getFullName();
                customerEmail = user.getEmail();
                customerPhone = user.getPhoneNumber();
            }
        }

        return new TicketDetailResponseDTO(
                ticket.getTicketUuid(),
                ticket.getTicketCode(),
                ticket.getStatus(),
                ticket.getSeatCode(),
                ticket.getSeat() != null ? ticket.getSeat().getSeatType() : "STANDARD",
                ticket.getUnitPrice(),
                ticket.getQrPayload(),
                ticket.getHmacSignature(),
                bookingOrder.getOrderCode(),
                customerName,
                customerEmail,
                customerPhone,
                movieInfo,
                showtimeInfo,
                fnbLines,
                ticket.getCheckedInAt(),
                ticket.getGateId(),
                ticket.getCreatedAt());
    }

    private String sanitizeFnbPaymentMethod(String method) {
        if (method == null || method.isBlank()) {
            return "INTEGRATED_ONLINE";
        }
        String upper = method.trim().toUpperCase(Locale.ROOT);
        return switch (upper) {
            case "VNPAY", "MOMO", "VIETQR", "CASH", "CARD", "MOCK_FALLBACK" -> upper;
            default -> "INTEGRATED_ONLINE";
        };
    }
}
