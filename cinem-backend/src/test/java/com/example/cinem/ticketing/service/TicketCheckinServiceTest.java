package com.example.cinem.ticketing.service;

import com.example.cinem.catalog.entity.Movie;
import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.ScreeningRoom;
import com.example.cinem.catalog.entity.Showtime;
import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.pos.entity.FnbItem;
import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.pos.entity.FnbOrderLine;
import com.example.cinem.pos.repository.FnbOrderRepository;
import com.example.cinem.ticketing.dto.CheckinOutcome;
import com.example.cinem.ticketing.dto.CheckinResultDTO;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.Ticket;
import com.example.cinem.ticketing.repository.BookingOrderRepository;
import com.example.cinem.ticketing.repository.TicketRepository;
import com.example.cinem.ticketing.service.impl.TicketCheckinServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class TicketCheckinServiceTest {

    private static final Instant START = Instant.parse("2026-11-20T12:00:00Z"); // 19:00 Vietnam time
    private static final UUID TICKET_UUID = UUID.fromString("11111111-2222-3333-4444-555555555555");
    private static final long SHOWTIME_ID = 7L;
    private static final long STAFF_ID = 3L;

    @Mock TicketRepository ticketRepository;
    @Mock BookingOrderRepository bookingOrderRepository;
    @Mock FnbOrderRepository fnbOrderRepository;
    @Mock UserRepository userRepository;
    @Mock AuditLogWriter auditLogWriter;

    private final TicketSecurityService security = new TicketSecurityService("test-secret-key-for-checkin-0123456789");

    private TicketCheckinServiceImpl service;
    private Showtime showtime;
    private Ticket ticket;
    private BookingOrder order;
    private String validQr;

    @BeforeEach
    void setUp() {
        service = new TicketCheckinServiceImpl(ticketRepository, bookingOrderRepository, fnbOrderRepository,
                userRepository, security, auditLogWriter, 30, 20);

        Movie movie = Movie.builder().id(2L).title("Dune: Hành Tinh Cát 2").posterUrl("/dune.jpg").build();
        ScreeningRoom room = ScreeningRoom.builder().id(1L).name("Phòng 1").roomType("ROOM_IMAX").build();
        showtime = Showtime.builder().id(SHOWTIME_ID).movie(movie).room(room)
                .startTime(START).endTime(START.plus(Duration.ofMinutes(166))).status("OPEN_BOOKING").build();
        PhysicalSeat seat = PhysicalSeat.builder().id(55L).seatCode("A5").seatType("VIP").build();

        validQr = security.generateQrPayload(TICKET_UUID, SHOWTIME_ID, "A5").qrPayload();
        ticket = Ticket.builder().ticketUuid(TICKET_UUID).ticketCode("TCK-1A2B3C4D").bookingOrderId(100L)
                .showtime(showtime).seat(seat).seatCode("A5").unitPrice(140000)
                .qrPayload(validQr).hmacSignature("sig").status("ISSUED").build();
        order = BookingOrder.builder().id(100L).orderCode("ORD-100").userId(4L).status("PAID")
                .totalAmount(140000).build();

        FnbItem popcorn = FnbItem.builder().id(1L).itemName("Combo Bắp Nước").unitPrice(89000).build();
        FnbOrder fnbOrder = FnbOrder.builder().id(9L).bookingOrderId(100L).posReceiptCode("FNB-AAAA1111").fulfillmentStatus("PENDING")
                .orderLines(List.of(FnbOrderLine.builder().fnbItem(popcorn).quantity(2).build())).build();

        lenient().when(ticketRepository.findByTicketUuidForUpdate(TICKET_UUID)).thenReturn(Optional.of(ticket));
        lenient().when(ticketRepository.findByTicketCodeForUpdate("TCK-1A2B3C4D")).thenReturn(Optional.of(ticket));
        lenient().when(bookingOrderRepository.findById(100L)).thenReturn(Optional.of(order));
        lenient().when(fnbOrderRepository.findByBookingOrderId(100L)).thenReturn(Optional.of(fnbOrder));
        lenient().when(userRepository.findById(4L))
                .thenReturn(Optional.of(User.builder().id(4L).fullName("Nguyễn Văn An").build()));
        lenient().when(userRepository.findById(STAFF_ID))
                .thenReturn(Optional.of(User.builder().id(STAFF_ID).fullName("Trần Soát Vé").build()));

        at(START.minus(Duration.ofMinutes(10)));
    }

    private void at(Instant now) {
        ReflectionTestUtils.setField(service, "clock", Clock.fixed(now, ZoneOffset.UTC));
    }

    @Test
    @DisplayName("Valid QR at window opening (-30m) is admitted and the ticket is consumed")
    void admitsAtWindowOpening() {
        Instant now = START.minus(Duration.ofMinutes(30));
        at(now);

        CheckinResultDTO result = service.checkInByQr(validQr, "GATE-1", STAFF_ID);

        assertThat(result.outcome()).isEqualTo(CheckinOutcome.ADMITTED);
        assertThat(result.admitted()).isTrue();
        assertThat(result.method()).isEqualTo("QR");
        assertThat(ticket.getStatus()).isEqualTo("CHECKED_IN");
        assertThat(ticket.getCheckedInAt()).isEqualTo(now);
        assertThat(ticket.getCheckedInBy()).isEqualTo(STAFF_ID);
        assertThat(ticket.getGateId()).isEqualTo("GATE-1");
        assertThat(result.checkedInAt()).isEqualTo(now);
        assertThat(result.checkedInByName()).isEqualTo("Trần Soát Vé");
        assertThat(result.ticket().seatCode()).isEqualTo("A5");
        assertThat(result.ticket().seatType()).isEqualTo("VIP");
        assertThat(result.ticket().movieTitle()).isEqualTo("Dune: Hành Tinh Cát 2");
        assertThat(result.ticket().roomType()).isEqualTo("ROOM_IMAX");
        assertThat(result.ticket().customerName()).isEqualTo("Nguyễn Văn An");
        assertThat(result.fnbLines()).containsExactly(new CheckinResultDTO.FnbLine("Combo Bắp Nước", 2));
        assertThat(result.fnbOrder()).isEqualTo(new CheckinResultDTO.FnbPickupInfo("FNB-AAAA1111", "PENDING", null, null));
        verify(ticketRepository).save(ticket);
        verify(auditLogWriter).record(eq(STAFF_ID), eq("TICKET_CHECKIN"), eq("tickets"),
                eq(TICKET_UUID.toString()), anyString());
    }

    @Test
    @DisplayName("Valid QR at window closing (+20m) is still admitted")
    void admitsAtWindowClosing() {
        at(START.plus(Duration.ofMinutes(20)));

        assertThat(service.checkInByQr(validQr, null, STAFF_ID).outcome()).isEqualTo(CheckinOutcome.ADMITTED);
    }

    @Test
    @DisplayName("One second before the window opens is rejected as too early")
    void rejectsTooEarly() {
        at(START.minus(Duration.ofMinutes(30)).minusSeconds(1));

        CheckinResultDTO result = service.checkInByQr(validQr, null, STAFF_ID);

        assertThat(result.outcome()).isEqualTo(CheckinOutcome.TOO_EARLY);
        assertThat(result.admitted()).isFalse();
        assertThat(result.message()).contains("18:30");
        assertThat(ticket.getStatus()).isEqualTo("ISSUED");
        verify(ticketRepository, never()).save(any());
    }

    @Test
    @DisplayName("One second after the window closes is rejected as too late")
    void rejectsTooLate() {
        at(START.plus(Duration.ofMinutes(20)).plusSeconds(1));

        CheckinResultDTO result = service.checkInByQr(validQr, null, STAFF_ID);

        assertThat(result.outcome()).isEqualTo(CheckinOutcome.TOO_LATE);
        assertThat(ticket.getStatus()).isEqualTo("ISSUED");
    }

    @Test
    @DisplayName("Scanning an already used ticket reports when and by whom it was used")
    void rejectsDuplicateScan() {
        Instant firstScan = START.minus(Duration.ofMinutes(15));
        ticket.setStatus("CHECKED_IN");
        ticket.setCheckedInAt(firstScan);
        ticket.setCheckedInBy(STAFF_ID);

        CheckinResultDTO result = service.checkInByQr(validQr, "GATE-2", STAFF_ID);

        assertThat(result.outcome()).isEqualTo(CheckinOutcome.ALREADY_USED);
        assertThat(result.admitted()).isFalse();
        assertThat(result.checkedInAt()).isEqualTo(firstScan);
        assertThat(result.checkedInByName()).isEqualTo("Trần Soát Vé");
        assertThat(result.ticket().seatCode()).isEqualTo("A5");
        // F&B handover stays available when admission is denied (UC16 R6)
        assertThat(result.fnbOrder()).isEqualTo(new CheckinResultDTO.FnbPickupInfo("FNB-AAAA1111", "PENDING", null, null));
        assertThat(ticket.getCheckedInAt()).isEqualTo(firstScan);
        verify(ticketRepository, never()).save(any());
        verify(auditLogWriter).record(eq(STAFF_ID), eq("TICKET_CHECKIN_DENIED"), eq("tickets"),
                eq(TICKET_UUID.toString()), anyString());
    }

    @Test
    @DisplayName("A tampered QR is rejected without touching the ticket and the attempt is audited")
    void rejectsForgedSignature() {
        String raw = new String(Base64.getDecoder().decode(validQr), StandardCharsets.UTF_8);
        String forged = Base64.getEncoder().encodeToString(
                raw.replace("|A5|", "|A6|").getBytes(StandardCharsets.UTF_8));

        CheckinResultDTO result = service.checkInByQr(forged, null, STAFF_ID);

        assertThat(result.outcome()).isEqualTo(CheckinOutcome.INVALID_QR);
        assertThat(result.ticket()).isNull();
        verify(ticketRepository, never()).findByTicketUuidForUpdate(any());
        verify(auditLogWriter).record(eq(STAFF_ID), eq("TICKET_CHECKIN_DENIED"), eq("tickets"),
                isNull(), anyString());
    }

    @Test
    @DisplayName("A payload that is not a Cinem QR at all is rejected as invalid")
    void rejectsGarbagePayload() {
        assertThat(service.checkInByQr("CINEM-OFFLINE-TICKET", null, STAFF_ID).outcome())
                .isEqualTo(CheckinOutcome.INVALID_QR);
    }

    @Test
    @DisplayName("A genuinely signed QR whose seat does not match the stored ticket is rejected")
    void rejectsQrNotMatchingStoredTicket() {
        String otherSeat = security.generateQrPayload(TICKET_UUID, SHOWTIME_ID, "B1").qrPayload();

        assertThat(service.checkInByQr(otherSeat, null, STAFF_ID).outcome()).isEqualTo(CheckinOutcome.INVALID_QR);
        assertThat(ticket.getStatus()).isEqualTo("ISSUED");
    }

    @Test
    @DisplayName("A validly signed QR for a ticket that no longer exists is reported as not found")
    void rejectsUnknownTicket() {
        UUID unknown = UUID.randomUUID();
        String qr = security.generateQrPayload(unknown, SHOWTIME_ID, "A5").qrPayload();

        assertThat(service.checkInByQr(qr, null, STAFF_ID).outcome()).isEqualTo(CheckinOutcome.NOT_FOUND);
    }

    @Test
    @DisplayName("Cancelled or expired tickets cannot be used")
    void rejectsCancelledTicket() {
        ticket.setStatus("CANCELLED");

        assertThat(service.checkInByQr(validQr, null, STAFF_ID).outcome())
                .isEqualTo(CheckinOutcome.TICKET_CANCELLED);
    }

    @Test
    @DisplayName("Tickets of a cancelled showtime cannot be used")
    void rejectsCancelledShowtime() {
        showtime.setStatus("CANCELLED");

        assertThat(service.checkInByQr(validQr, null, STAFF_ID).outcome())
                .isEqualTo(CheckinOutcome.SHOWTIME_CANCELLED);
        assertThat(ticket.getStatus()).isEqualTo("ISSUED");
    }

    @Test
    @DisplayName("Tickets of an order that is not paid cannot be used")
    void rejectsUnpaidOrder() {
        order.setStatus("PENDING_PAYMENT");

        assertThat(service.checkInByQr(validQr, null, STAFF_ID).outcome())
                .isEqualTo(CheckinOutcome.ORDER_NOT_PAID);
        assertThat(ticket.getStatus()).isEqualTo("ISSUED");
    }

    @Test
    @DisplayName("Manual check-in normalises the typed code and admits the ticket")
    void admitsManualCode() {
        CheckinResultDTO result = service.checkInByCode("  tck-1a2b3c4d ", "GATE-1", STAFF_ID);

        assertThat(result.outcome()).isEqualTo(CheckinOutcome.ADMITTED);
        assertThat(result.method()).isEqualTo("MANUAL");
        assertThat(ticket.getStatus()).isEqualTo("CHECKED_IN");
    }

    @Test
    @DisplayName("Manual check-in with an unknown code is reported as not found")
    void rejectsUnknownManualCode() {
        CheckinResultDTO result = service.checkInByCode("TCK-00000000", null, STAFF_ID);

        assertThat(result.outcome()).isEqualTo(CheckinOutcome.NOT_FOUND);
        assertThat(result.method()).isEqualTo("MANUAL");
    }
}
