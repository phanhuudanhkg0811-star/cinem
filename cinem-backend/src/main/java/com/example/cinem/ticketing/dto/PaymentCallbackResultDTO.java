package com.example.cinem.ticketing.dto;

public record PaymentCallbackResultDTO(
        String orderCode,
        boolean success,
        String transactionId,
        String paymentChannel,
        Integer amount,
        String message,
        BookingOrderResponse booking
) {}
