package com.example.cinem.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateRoomRequest(
        @NotBlank(message = "Tên phòng không được để trống.")
        @Size(max = 100, message = "Tên phòng tối đa 100 ký tự.")
        String name,

        @NotNull(message = "Loại phòng không được để trống.")
        @Pattern(regexp = "ROOM_2D|ROOM_3D|ROOM_IMAX", message = "Loại phòng phải là ROOM_2D, ROOM_3D hoặc ROOM_IMAX.")
        String roomType
) {
}
