package com.example.cinem.ticketing.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreatePaymentUrlRequest(
        @NotNull(message = "ID suất chiếu không được để trống")
        Long showtimeId,

        @NotEmpty(message = "Danh sách ghế không được để trống")
        @Size(max = 8, message = "Mỗi lần đặt chỉ được chọn tối đa 8 ghế.")
        List<Long> seatIds,

        String guestName,
        String guestEmail,
        String guestPhone,
        String clientToken,
        String couponCode,
        String paymentMethod, // VNPAY, MOMO, MOCK_FALLBACK
        String clientIp,
        @Valid List<CreateBookingRequest.BookingFnbItemRequest> fnbItems
) {}
