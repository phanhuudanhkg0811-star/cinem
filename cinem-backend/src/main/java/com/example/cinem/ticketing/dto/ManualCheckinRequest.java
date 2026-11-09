package com.example.cinem.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ManualCheckinRequest(
        @NotBlank(message = "Vui lòng nhập mã vé")
        @Size(max = 32, message = "Mã vé tối đa 32 ký tự")
        String ticketCode,

        @Size(max = 50, message = "Mã cổng tối đa 50 ký tự")
        String gateId
) {}
