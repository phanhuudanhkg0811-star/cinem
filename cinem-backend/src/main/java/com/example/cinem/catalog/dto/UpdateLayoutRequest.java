package com.example.cinem.catalog.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.List;

/** Changed seats only. */
public record UpdateLayoutRequest(
        @NotEmpty(message = "Phải có ít nhất một ghế thay đổi.")
        List<@Valid @NotNull(message = "Ghế không hợp lệ.") SeatChange> seats
) {

    public record SeatChange(
            @NotNull(message = "Mã ghế không được để trống.")
            Long id,

            @NotNull(message = "Loại ghế không được để trống.")
            @Pattern(regexp = "STANDARD|VIP|SWEETBOX|BLOCKED",
                    message = "Loại ghế phải là STANDARD, VIP, SWEETBOX hoặc BLOCKED.")
            String seatType
    ) {
    }
}
