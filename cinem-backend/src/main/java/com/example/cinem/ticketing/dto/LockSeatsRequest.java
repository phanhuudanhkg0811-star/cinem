package com.example.cinem.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record LockSeatsRequest(
        @NotEmpty(message = "Vui lòng chọn ít nhất một ghế để giữ chỗ.")
        List<Long> seatIds,

        @NotBlank(message = "clientToken không được để trống.")
        String clientToken
) {}

