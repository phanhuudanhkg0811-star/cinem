package com.example.cinem.landing.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record ReorderHeroSlidesRequest(
        @NotEmpty(message = "Danh sách cập nhật thứ tự không được để trống")
        List<SlideOrderItem> items
) {
    public record SlideOrderItem(
            @NotNull(message = "ID slide không được để trống")
            Long id,

            @NotNull(message = "Thứ tự không được để trống")
            Integer displayOrder
    ) {}
}
