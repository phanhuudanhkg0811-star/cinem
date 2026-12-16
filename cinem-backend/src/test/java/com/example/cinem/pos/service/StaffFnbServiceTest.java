package com.example.cinem.pos.service;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.pos.dto.FnbLookupRequest;
import com.example.cinem.pos.dto.FnbPickupDTO;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.pos.service.impl.StaffFnbServiceImpl;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.Ticket;
import com.example.cinem.ticketing.repository.BookingOrderRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.TicketSecurityService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("unchecked")
class StaffFnbServiceTest {

    private static final UUID TICKET_UUID = UUID.fromString("11111111-2222-3333-4444-555555555555");
    private static final long SHOWTIME_ID = 7L;
    private static final long STAFF_ID = 3L;
    private static final Instant START = Instant.parse("2026-11-20T12:00:00Z");
    private static final Instant NOW = Instant.parse("2026-11-20T11:15:00Z"); // 18:15 Vietnam time

    @Mock FnbOrderRepository fnbOrderRepository;
    @Mock BookingOrderRepository bookingOrderRepository;
    @Mock TicketRepository ticketRepository;
    @Mock UserRepository userRepository;
    @Mock AuditLogWriter auditLogWriter;

    private final TicketSecurityService security = new TicketSecurityService("test-secret-key-for-fnb-0123456789");

    private StaffFnbServiceImpl service;
    private BookingOrder booking;
    private Ticket ticket;
    private FnbOrder bookingFnb;
    private FnbOrder standaloneFnb;
    private User staff;
    private String validQr;

    @BeforeEach
    void setUp() {
        service = new StaffFnbServiceImpl(fnbOrderRepository, bookingOrderRepository, ticketRepository,
                userRepository, security, auditLogWriter);
        ReflectionTestUtils.setField(service, "clock", Clock.fixed(NOW, ZoneOffset.UTC));

        Movie movie = Movie.builder().id(2L).title("Dune").build();
        ScreeningRoom room = ScreeningRoom.builder().id(1L).name("Phòng 1").build();
        Showtime showtime = Showtime.builder().id(SHOWTIME_ID).movie(movie).room(room).startTime(START).build();

        validQr = security.generateQrPayload(TICKET_UUID, SHOWTIME_ID, "A5").qrPayload();
        ticket = Ticket.builder().ticketUuid(TICKET_UUID).ticketCode("TCK-1A2B3C4D").bookingOrderId(100L)
                .showtime(showtime).seatCode("A5").status("ISSUED").build();
        booking = BookingOrder.builder().id(100L).orderCode("CNM-20261109-1A2B3C4D").userId(4L)
                .showtime(showtime).status("PAID").build();

        FnbItem combo = FnbItem.builder().id(1L).itemName("Combo Bắp Nước").unitPrice(89000).build();
        bookingFnb = FnbOrder.builder().id(9L).posReceiptCode("FNB-BOOK1111").bookingOrderId(100L)
                .guestName("Nguyễn Văn An").totalAmount(178000).paymentMethod("INTEGRATED_ONLINE")
                .fulfillmentStatus("PENDING").orderLines(new ArrayList<>()).build();
        bookingFnb.getOrderLines().add(FnbOrderLine.builder().fnbOrder(bookingFnb).fnbItem(combo)
                .quantity(2).subtotalPrice(178000).build());
        standaloneFnb = FnbOrder.builder().id(10L).posReceiptCode("FNB-ALONE222").guestName("Khách lẻ")
                .guestPhone("0900000000").totalAmount(50000).paymentMethod("CASH")
                .fulfillmentStatus("PENDING").orderLines(new ArrayList<>()).build();

        staff = User.builder().id(STAFF_ID).fullName("Trần Giao Món").build();

        lenient().when(ticketRepository.findByTicketUuid(TICKET_UUID)).thenReturn(Optional.of(ticket));
        lenient().when(ticketRepository.findByTicketCode("TCK-1A2B3C4D")).thenReturn(Optional.of(ticket));
        lenient().when(ticketRepository.findByBookingOrderIdIn(any())).thenReturn(List.of(ticket));
        lenient().when(bookingOrderRepository.findById(100L)).thenReturn(Optional.of(booking));
        lenient().when(bookingOrderRepository.findAllById(any())).thenReturn(List.of(booking));
        lenient().when(bookingOrderRepository.findByOrderCode("CNM-20261109-1A2B3C4D")).thenReturn(Optional.of(booking));
        lenient().when(fnbOrderRepository.findByBookingOrderId(100L)).thenReturn(Optional.of(bookingFnb));
        lenient().when(fnbOrderRepository.findByPosReceiptCode("FNB-BOOK1111")).thenReturn(Optional.of(bookingFnb));
        lenient().when(fnbOrderRepository.findByPosReceiptCode("FNB-ALONE222")).thenReturn(Optional.of(standaloneFnb));
        lenient().when(fnbOrderRepository.findByPosReceiptCodeForUpdate("FNB-BOOK1111")).thenReturn(Optional.of(bookingFnb));
        lenient().when(fnbOrderRepository.findByPosReceiptCodeForUpdate("FNB-ALONE222")).thenReturn(Optional.of(standaloneFnb));
        lenient().when(userRepository.findById(STAFF_ID)).thenReturn(Optional.of(staff));
    }

    private void assertBookingDto(FnbPickupDTO dto) {
        assertThat(dto.source()).isEqualTo("BOOKING");
        assertThat(dto.receiptCode()).isEqualTo("FNB-BOOK1111");
        assertThat(dto.orderCode()).isEqualTo("CNM-20261109-1A2B3C4D");
        assertThat(dto.ticketCodes()).containsExactly("TCK-1A2B3C4D");
        assertThat(dto.movieTitle()).isEqualTo("Dune");
        assertThat(dto.roomName()).isEqualTo("Phòng 1");
        assertThat(dto.showtimeStart()).isEqualTo(START);
        assertThat(dto.customerName()).isEqualTo("Nguyễn Văn An");
        assertThat(dto.items()).containsExactly(new FnbPickupDTO.Item("Combo Bắp Nước", 2, 178000));
        assertThat(dto.fulfillmentStatus()).isEqualTo("PENDING");
    }

    @Test
    @DisplayName("Lookup by ticket QR resolves the booking combo without checking the ticket in")
    void lookupByQr() {
        assertBookingDto(service.lookup(new FnbLookupRequest(validQr, null)));
        assertThat(ticket.getStatus()).isEqualTo("ISSUED");
        verify(ticketRepository, never()).save(any());
    }

    @Test
    @DisplayName("Lookup by forged QR is a 400")
    void lookupByInvalidQr() {
        assertThatThrownBy(() -> service.lookup(new FnbLookupRequest("garbage", null)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("Lookup by ticket code")
    void lookupByTicketCode() {
        assertBookingDto(service.lookup(new FnbLookupRequest(null, " tck-1a2b3c4d ")));
    }

    @Test
    @DisplayName("Lookup by booking order code")
    void lookupByOrderCode() {
        assertBookingDto(service.lookup(new FnbLookupRequest(null, "CNM-20261109-1A2B3C4D")));
    }

    @Test
    @DisplayName("Lookup by receipt code resolves a booking order")
    void lookupByReceiptCodeBooking() {
        assertBookingDto(service.lookup(new FnbLookupRequest(null, "FNB-BOOK1111")));
    }

    @Test
    @DisplayName("Lookup by receipt code resolves a standalone order without booking data")
    void lookupByReceiptCodeStandalone() {
        FnbPickupDTO dto = service.lookup(new FnbLookupRequest(null, "FNB-ALONE222"));

        assertThat(dto.source()).isEqualTo("STANDALONE");
        assertThat(dto.orderCode()).isNull();
        assertThat(dto.ticketCodes()).isEmpty();
        assertThat(dto.movieTitle()).isNull();
        assertThat(dto.showtimeStart()).isNull();
        assertThat(dto.customerName()).isEqualTo("Khách lẻ");
        assertThat(dto.customerPhone()).isEqualTo("0900000000");
    }

    @Test
    @DisplayName("Unknown codes are 404, unsupported formats and ambiguous input are 400")
    void lookupErrors() {
        assertThatThrownBy(() -> service.lookup(new FnbLookupRequest(null, "FNB-MISSING1")))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.lookup(new FnbLookupRequest(null, "XYZ-1")))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.lookup(new FnbLookupRequest(null, null)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.lookup(new FnbLookupRequest(validQr, "FNB-BOOK1111")))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("Ticket of a booking without a combo is 404")
    void lookupBookingWithoutCombo() {
        when(fnbOrderRepository.findByBookingOrderId(100L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.lookup(new FnbLookupRequest(null, "TCK-1A2B3C4D")))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("Fulfilling a booking whose order is not PAID is a 400 and changes nothing")
    void fulfillRejectsUnpaidBooking() {
        booking.setStatus("PENDING_PAYMENT");

        assertThatThrownBy(() -> service.fulfill("FNB-BOOK1111", STAFF_ID))
                .isInstanceOf(BadRequestException.class);

        assertThat(bookingFnb.getFulfillmentStatus()).isEqualTo("PENDING");
        verify(fnbOrderRepository, never()).save(any());
        verify(auditLogWriter, never()).record(any(), anyString(), anyString(), anyString(), anyString());
    }

    @Test
    void fulfillRejectsCancelledOrdersWithoutChangingState() {
        for (FnbOrder order : List.of(standaloneFnb, bookingFnb)) {
            order.setFulfillmentStatus("CANCELLED");

            assertThatThrownBy(() -> service.fulfill(order.getPosReceiptCode(), STAFF_ID))
                    .isInstanceOf(ConflictException.class)
                    .hasMessage("Đơn bắp nước đã bị hủy, không thể giao.");

            assertThat(order.getFulfillmentStatus()).isEqualTo("CANCELLED");
            assertThat(order.getFulfilledAt()).isNull();
        }
        verify(fnbOrderRepository, never()).save(any());
        verify(auditLogWriter, never()).record(any(), anyString(), anyString(), anyString(), anyString());
    }

    @Test
    void historyAcceptsCancelledStatus() {
        bookingFnb.setFulfillmentStatus("CANCELLED");
        Page<FnbOrder> page = new PageImpl<>(List.of(bookingFnb), PageRequest.of(0, 20), 1);
        when(fnbOrderRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);

        PageResponse<FnbPickupDTO> result = service.listOrders("CANCELLED", null, null, null, 1, 20);

        assertThat(result.items()).extracting(FnbPickupDTO::fulfillmentStatus).containsExactly("CANCELLED");
    }

    @Test
    @DisplayName("First confirmation marks FULFILLED, stores staff and time, and writes an audit entry")
    void fulfillFirstTime() {
        FnbPickupDTO dto = service.fulfill("fnb-book1111", STAFF_ID);

        assertThat(dto.fulfillmentStatus()).isEqualTo("FULFILLED");
        assertThat(dto.fulfilledAt()).isEqualTo(NOW);
        assertThat(dto.fulfilledByName()).isEqualTo("Trần Giao Món");
        assertThat(bookingFnb.getStaff()).isSameAs(staff);
        verify(fnbOrderRepository).save(bookingFnb);
        verify(auditLogWriter).record(eq(STAFF_ID), eq("FNB_HANDOVER_CONFIRMED"), eq("fnb_orders"),
                eq("FNB-BOOK1111"), anyString());
    }

    @Test
    @DisplayName("Standalone orders can be fulfilled without a booking")
    void fulfillStandalone() {
        FnbPickupDTO dto = service.fulfill("FNB-ALONE222", STAFF_ID);

        assertThat(dto.source()).isEqualTo("STANDALONE");
        assertThat(dto.fulfillmentStatus()).isEqualTo("FULFILLED");
        verify(bookingOrderRepository, never()).findById(any());
    }

    @Test
    @DisplayName("Second confirmation is a 409 naming the time and staff, and changes nothing")
    void fulfillSecondTimeConflicts() {
        service.fulfill("FNB-BOOK1111", STAFF_ID);

        assertThatThrownBy(() -> service.fulfill("FNB-BOOK1111", STAFF_ID))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Đơn bắp nước đã được giao lúc 18:15 20/11 bởi Trần Giao Món.");

        verify(fnbOrderRepository).save(bookingFnb); // only the first call saved
        verify(auditLogWriter).record(any(), anyString(), anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("Fulfilling an unknown receipt code is a 404")
    void fulfillUnknown() {
        assertThatThrownBy(() -> service.fulfill("FNB-MISSING1", STAFF_ID))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("History passes paging through, converts to 1-based page info and maps rows")
    void listOrdersPassesParameters() {
        Page<FnbOrder> page = new PageImpl<>(List.of(bookingFnb, standaloneFnb), PageRequest.of(1, 5), 12);
        when(fnbOrderRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);

        PageResponse<FnbPickupDTO> response = service.listOrders("pending",
                LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 9), " an ", 2, 5);

        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(fnbOrderRepository).findAll(any(Specification.class), pageable.capture());
        assertThat(pageable.getValue().getPageNumber()).isEqualTo(1);
        assertThat(pageable.getValue().getPageSize()).isEqualTo(5);
        assertThat(pageable.getValue().getSort().getOrderFor("createdAt").isDescending()).isTrue();
        assertThat(response.page()).isEqualTo(2);
        assertThat(response.limit()).isEqualTo(5);
        assertThat(response.totalItems()).isEqualTo(12);
        assertThat(response.totalPages()).isEqualTo(3);
        assertThat(response.items()).extracting(FnbPickupDTO::receiptCode)
                .containsExactly("FNB-BOOK1111", "FNB-ALONE222");
        verify(bookingOrderRepository).findAllById(Set.of(100L));
    }

    @Test
    @DisplayName("History rejects bad status, inverted dates and out-of-range paging")
    void listOrdersValidatesInput() {
        assertThatThrownBy(() -> service.listOrders("DONE", null, null, null, 1, 20))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.listOrders("ALL", LocalDate.of(2026, 11, 9), LocalDate.of(2026, 11, 1), null, 1, 20))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.listOrders("ALL", null, null, null, 0, 20))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.listOrders("ALL", null, null, null, 1, 101))
                .isInstanceOf(BadRequestException.class);
    }
}
