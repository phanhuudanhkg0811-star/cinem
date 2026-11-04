package com.example.cinem.catalog.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

public record CreateShowtimeRequest(
        @NotNull(message = "Phim không được để trống.")
        Long movieId,

        @NotNull(message = "Phòng chiếu không được để trống.")
        Long roomId,

        @NotNull(message = "Ngày chiếu không được để trống.")
        LocalDate date,

        @NotNull(message = "Giờ bắt đầu không được để trống.")
        LocalTime startTime,

        @NotNull(message = "Giá vé cơ bản không được để trống.")
        @Min(value = 0, message = "Giá vé cơ bản không được âm.")
        Integer basePrice
) {
}
