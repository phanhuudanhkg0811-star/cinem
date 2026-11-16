package com.example.cinem.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record LockSeatsRequest(
        @NotEmpty(message = "Vui lòng chọn ít nhất một ghế để giữ chỗ.")
        @Size(max = 8, message = "Bạn chỉ có thể giữ tối đa 8 ghế trong một lần đặt.")
        List<Long> seatIds,

        @NotBlank(message = "clientToken không được để trống.")
        String clientToken
) {}

