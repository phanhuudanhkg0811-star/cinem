package com.example.cinem.notification.service;

import com.example.cinem.pos.entity.FnbOrder;
import com.example.cinem.ticketing.entity.BookingOrder;
import com.example.cinem.ticketing.entity.Ticket;

import java.util.List;

public interface EmailService {

    /**
     * Gửi email biên nhận đơn bắp nước (kèm mã FNB & danh sách món).
     */
    void sendFnbOrderReceipt(FnbOrder order);

    /**
     * Gửi email xác nhận đặt vé xem phim điện tử (kèm mã vé, suất chiếu & ghế).
     */
    void sendBookingTicketEmail(BookingOrder order, List<Ticket> tickets);
}
