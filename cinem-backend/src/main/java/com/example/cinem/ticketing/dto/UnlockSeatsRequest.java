package com.example.cinem.ticketing.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public record UnlockSeatsRequest(
        List<Long> seatIds,

        @NotBlank(message = "clientToken không được để trống.")
        String clientToken
) {}

