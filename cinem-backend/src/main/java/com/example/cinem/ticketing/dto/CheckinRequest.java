package com.example.cinem.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CheckinRequest(
        @NotBlank(message = "Thiếu dữ liệu mã QR")
        @Size(max = 512, message = "Dữ liệu mã QR quá dài")
        String qrPayload,

        @Size(max = 50, message = "Mã cổng tối đa 50 ký tự")
        String gateId
) {}
