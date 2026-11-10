package com.example.cinem.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record MockPaymentCompleteRequest(
        @NotBlank(message = "Mã đơn hàng không được để trống")
        String orderCode,

        @NotNull(message = "Trạng thái thanh toán không được để trống")
        Boolean success,

        String channel
) {
    public MockPaymentCompleteRequest(String orderCode, Boolean success) {
        this(orderCode, success, "MOCK_FALLBACK");
    }
}
