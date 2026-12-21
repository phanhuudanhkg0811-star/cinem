package com.example.cinem.notification.dto;

import java.time.Instant;
import java.util.List;

/** Immutable delivery data. No persistence objects ever leave the checkout transaction. */
public record BookingTicketEmail(
        String recipient, String orderCode, String movieTitle, String roomName,
        String roomType, Instant showtimeStart, Integer totalAmount, List<SeatTicket> tickets) {

    public BookingTicketEmail {
        tickets = List.copyOf(tickets);
    }

    public record SeatTicket(String seatCode, String ticketCode, Integer unitPrice) {}
}
