package com.example.cinem.catalog.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record RoomStatusRequest(
        @NotNull(message = "Trạng thái không được để trống.")
        @Pattern(regexp = "ACTIVE|MAINTENANCE", message = "Trạng thái phải là ACTIVE hoặc MAINTENANCE.")
        String status
) {
}
