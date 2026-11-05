package com.example.cinem.ticketing.service.impl;

import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.catalog.repository.PhysicalSeatRepository;
import com.example.cinem.catalog.repository.ShowtimeRepository;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.pos.repository.FnbItemRepository;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.Ticket;
import com.example.cinem.ticketing.repository.BookingOrderRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.BookingService;
import com.example.cinem.ticketing.service.SeatLockService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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

    @Override
    @Transactional
    public BookingOrderResponse createBooking(CreateBookingRequest request, Long userId) {
        log.info("Processing booking for showtimeId={}, seatCount={}, userId={}, clientToken={}",
                request.showtimeId(), request.seatIds().size(), userId, request.clientToken());

        Showtime showtime = showtimeRepository.findByIdWithDetails(request.showtimeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy suất chiếu với ID: " + request.showtimeId()));

        ScreeningRoom room = showtime.getRoom();
        int basePrice = (showtime.getBasePrice() != null) ? showtime.getBasePrice() : 90000;
        int roomSurcharge = calculateRoomSurcharge(room.getRoomType());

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
                throw new ConflictException("Ghế " + seat.getSeatCode() + " vừa được khách hàng khác đặt mua. Vui lòng chọn ghế khác.");
            }
        }

        // 1.1 Kiểm tra quyền sở hữu Lock trên Redis: Đảm bảo không bị người khác giữ
        Map<Long, String> activeLocks = seatLockService.getActiveLocks(showtime.getId());
        for (PhysicalSeat seat : seats) {
            String lockHolder = activeLocks.get(seat.getId());
            if (lockHolder != null && (request.clientToken() == null || !request.clientToken().equals(lockHolder))) {
                throw new ConflictException("Ghế " + seat.getSeatCode() + " đang được khách hàng khác giữ chỗ. Vui lòng chọn ghế khác.");
            }
        }

        // 2. Calculate seat total & individual prices
        int seatSubtotal = 0;
        Map<Long, Integer> seatPrices = new HashMap<>();
        for (PhysicalSeat seat : seats) {
            int seatPrice = basePrice + calculateSeatSurcharge(seat.getSeatType()) + roomSurcharge;
            seatPrices.put(seat.getId(), seatPrice);
            seatSubtotal += seatPrice;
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

        // 4. Process F&B (if requested)
        int fnbSubtotal = 0;
        List<BookingOrderResponse.BookingFnbLineDTO> fnbLineDTOs = new ArrayList<>();
        List<FnbItem> fnbItemsToOrder = new ArrayList<>();
        Map<Long, Integer> fnbQuantities = new HashMap<>();

        if (request.fnbItems() != null && !request.fnbItems().isEmpty()) {
            for (var itemReq : request.fnbItems()) {
                if (itemReq.quantity() != null && itemReq.quantity() > 0) {
                    FnbItem fnbItem = fnbItemRepository.findById(itemReq.fnbItemId())
                            .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món bắp nước với ID: " + itemReq.fnbItemId()));
                    int lineTotal = fnbItem.getUnitPrice() * itemReq.quantity();
                    fnbSubtotal += lineTotal;
                    fnbItemsToOrder.add(fnbItem);
                    fnbQuantities.put(fnbItem.getId(), itemReq.quantity());
                    fnbLineDTOs.add(new BookingOrderResponse.BookingFnbLineDTO(
                            fnbItem.getId(),
                            fnbItem.getItemName(),
                            itemReq.quantity(),
                            fnbItem.getUnitPrice(),
                            lineTotal
                    ));
                }
            }
        }

        int totalAmount = seatSubtotal + fnbSubtotal;

        // 5. Generate unique Order Code
        String dateStr = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String orderCode = "CNM-" + dateStr + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        // 6. Save BookingOrder (PAID status)
        BookingOrder bookingOrder = BookingOrder.builder()
                .orderCode(orderCode)
                .userId(userId)
                .showtime(showtime)
                .seatSubtotal(seatSubtotal)
                .fnbSubtotal(fnbSubtotal)
                .discountAmount(0)
                .totalAmount(totalAmount)
                .status("PAID")
                .guestEmail(customerEmail)
                .guestPhone(customerPhone)
                .build();

        bookingOrder = bookingOrderRepository.save(bookingOrder);

        // 7. Create Tickets (status = "ISSUED") -> Automatically BLOCKS seats in real-time seat map query!
        List<BookingOrderResponse.TicketDetailDTO> ticketDTOs = new ArrayList<>();

        for (PhysicalSeat seat : seats) {
            String ticketCode = "TCK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            String qrPayload = "CINEM-TICKET:" + ticketCode + ":" + showtime.getId() + ":" + seat.getSeatCode();
            String hmacSignature = UUID.randomUUID().toString();

            Ticket ticket = Ticket.builder()
                    .ticketCode(ticketCode)
                    .bookingOrderId(bookingOrder.getId())
                    .showtime(showtime)
                    .seat(seat)
                    .seatCode(seat.getSeatCode())
                    .unitPrice(seatPrices.get(seat.getId()))
                    .qrPayload(qrPayload)
                    .hmacSignature(hmacSignature)
                    .status("ISSUED")
                    .build();

            ticket = ticketRepository.save(ticket);

            ticketDTOs.add(new BookingOrderResponse.TicketDetailDTO(
                    ticket.getTicketUuid(),
                    ticket.getTicketCode(),
                    seat.getId(),
                    seat.getSeatCode(),
                    seat.getSeatType(),
                    ticket.getUnitPrice(),
                    ticket.getQrPayload()
            ));
        }

        // 8. Create FnbOrder (if F&B chosen)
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
                    .paymentMethod(request.paymentMethod() != null ? request.paymentMethod() : "INTEGRATED_ONLINE")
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

        // 9. Giải phóng Redis Seat Lock sau khi đã phát hành vé thành công
        seatLockService.releaseLocksForBooking(showtime.getId(), request.seatIds());

        log.info("Booking completed successfully: orderCode={}, totalAmount={}", orderCode, totalAmount);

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
                request.paymentMethod() != null ? request.paymentMethod() : "MOMO",
                ticketDTOs,
                fnbLineDTOs,
                bookingOrder.getCreatedAt() != null ? bookingOrder.getCreatedAt() : Instant.now()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public BookingOrderResponse getBookingByOrderCode(String orderCode) {
        BookingOrder bookingOrder = bookingOrderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt vé với mã: " + orderCode));

        Showtime showtime = bookingOrder.getShowtime();
        ScreeningRoom room = showtime.getRoom();

        List<BookingOrderResponse.TicketDetailDTO> ticketDTOs = bookingOrder.getTickets().stream()
                .map(t -> new BookingOrderResponse.TicketDetailDTO(
                        t.getTicketUuid(),
                        t.getTicketCode(),
                        t.getSeat().getId(),
                        t.getSeatCode(),
                        t.getSeat().getSeatType(),
                        t.getUnitPrice(),
                        t.getQrPayload()
                ))
                .toList();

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
                null,
                bookingOrder.getGuestEmail(),
                bookingOrder.getGuestPhone(),
                "ONLINE",
                ticketDTOs,
                List.of(),
                bookingOrder.getCreatedAt()
        );
    }

    private int calculateRoomSurcharge(String roomType) {
        if (roomType == null) return 0;
        return switch (roomType.toUpperCase()) {
            case "ROOM_IMAX" -> 30000;
            case "ROOM_3D" -> 15000;
            default -> 0;
        };
    }

    private int calculateSeatSurcharge(String seatType) {
        if (seatType == null) return 0;
        return switch (seatType.toUpperCase()) {
            case "VIP" -> 20000;
            case "SWEETBOX" -> 35000;
            default -> 0;
        };
    }
}
