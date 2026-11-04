package com.example.cinem.catalog.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/** {@code seats} lists the non-standard seats only; every other cell of the grid is STANDARD. */
public record CreateRoomRequest(
        @NotBlank(message = "Tên phòng không được để trống.")
        @Size(max = 100, message = "Tên phòng tối đa 100 ký tự.")
        String name,

        @NotNull(message = "Loại phòng không được để trống.")
        @Pattern(regexp = "ROOM_2D|ROOM_3D|ROOM_IMAX", message = "Loại phòng phải là ROOM_2D, ROOM_3D hoặc ROOM_IMAX.")
        String roomType,

        @NotNull(message = "Số hàng không được để trống.")
        @Min(value = 1, message = "Số hàng phải từ 1 đến 26.")
        @Max(value = 26, message = "Số hàng phải từ 1 đến 26.")
        Integer rows,

        @NotNull(message = "Số cột không được để trống.")
        @Min(value = 1, message = "Số cột phải từ 1 đến 30.")
        @Max(value = 30, message = "Số cột phải từ 1 đến 30.")
        Integer columns,

        List<@Valid @NotNull(message = "Ghế không hợp lệ.") SeatSpec> seats
) {

    public record SeatSpec(
            @NotBlank(message = "Hàng ghế không được để trống.")
            String seatRow,

            @NotNull(message = "Cột ghế không được để trống.")
            Integer seatColumn,

            @NotNull(message = "Loại ghế không được để trống.")
            @Pattern(regexp = "STANDARD|VIP|SWEETBOX|BLOCKED",
                    message = "Loại ghế phải là STANDARD, VIP, SWEETBOX hoặc BLOCKED.")
            String seatType
    ) {
    }
}
