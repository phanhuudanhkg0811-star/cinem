package com.example.cinem.ticketing.service;

import com.example.cinem.ticketing.dto.BookingOrderResponse;
import com.example.cinem.ticketing.dto.CreateBookingRequest;

public interface BookingService {

    BookingOrderResponse createBooking(CreateBookingRequest request, Long userId);

    BookingOrderResponse getBookingByOrderCode(String orderCode);
}

