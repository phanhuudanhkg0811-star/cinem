package com.example.cinem.ticketing.service;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;
import com.example.cinem.ticketing.dto.MyBookingOrderSummaryDTO;
import com.example.cinem.ticketing.dto.TicketDetailResponseDTO;

import java.util.UUID;

public interface BookingService {

    BookingOrderResponse createBooking(CreateBookingRequest request, Long userId);

    BookingOrderResponse getBookingByOrderCode(String orderCode);

    PageResponse<MyBookingOrderSummaryDTO> getMyOrders(Long userId, String status, int page, int limit);

    TicketDetailResponseDTO getTicketDetail(UUID ticketUuid, Long currentUserId, String currentRole);
}
