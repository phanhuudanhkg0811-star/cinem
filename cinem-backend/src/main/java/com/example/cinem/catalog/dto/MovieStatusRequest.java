package com.example.cinem.catalog.dto;

import com.example.cinem.catalog.entity.MovieStatus;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record MovieStatusRequest(
        @NotEmpty(message = "Phải chọn ít nhất một phim.")
        List<@NotNull(message = "Mã phim không hợp lệ.") Long> ids,

        @NotNull(message = "Trạng thái không được để trống.")
        MovieStatus status
) {
}
