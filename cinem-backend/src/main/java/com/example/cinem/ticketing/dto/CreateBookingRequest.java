package com.example.cinem.ticketing.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record CreateBookingRequest(
                @NotNull(message = "Mã suất chiếu không được để trống.") Long showtimeId,

                @NotEmpty(message = "Vui lòng chọn ít nhất một ghế.") List<Long> seatIds,

                String clientToken,
                String paymentMethod,
                String guestName,
                String guestEmail,
                String guestPhone,
                List<BookingFnbItemRequest> fnbItems,
                String couponCode) {
        public record BookingFnbItemRequest(
                        @NotNull Long fnbItemId,
                        @NotNull Integer quantity) {
        }
}