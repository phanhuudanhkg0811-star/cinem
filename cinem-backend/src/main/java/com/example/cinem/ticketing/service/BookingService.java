package com.example.cinem.ticketing.service;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;
import com.example.cinem.ticketing.dto.MyBookingOrderSummaryDTO;
import com.example.cinem.ticketing.dto.TicketDetailResponseDTO;

import java.util.UUID;

public interface BookingService {

    BookingOrderResponse createBooking(CreateBookingRequest request, Long userId);

    BookingOrderResponse initiatePendingBooking(CreateBookingRequest request, Long userId);

    BookingOrderResponse completePaidBooking(String orderCode, String transactionId, String paymentChannel, String gatewayResponse);

    void markPaymentFailed(String orderCode, String reason, String transactionId, String paymentChannel, String gatewayResponse);

    BookingOrderResponse getBookingByOrderCode(String orderCode);

    PageResponse<MyBookingOrderSummaryDTO> getMyOrders(Long userId, String status, int page, int limit);

    TicketDetailResponseDTO getTicketDetail(UUID ticketUuid, Long currentUserId, String currentRole);
}
