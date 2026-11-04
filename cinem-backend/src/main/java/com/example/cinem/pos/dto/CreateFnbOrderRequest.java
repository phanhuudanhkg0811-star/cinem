package com.example.cinem.pos.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record CreateFnbOrderRequest(
        String guestName,
        String guestPhone,
        String guestEmail,
        String couponCode,
        String paymentMethod,
        @NotEmpty(message = "Danh sách món bắp nước không được để trống")
        List<OrderItemDto> items
) {
    public record OrderItemDto(
            @NotNull(message = "ID món không được để trống")
            Long itemId,
            @NotNull(message = "Số lượng không được để trống")
            Integer quantity
    ) {}
}

