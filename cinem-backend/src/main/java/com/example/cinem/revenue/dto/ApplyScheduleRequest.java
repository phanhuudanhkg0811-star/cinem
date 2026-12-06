package com.example.cinem.revenue.dto;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ApplyScheduleRequest(
        @NotNull(message = "Danh sách suất chiếu không được để trống.")
        @Size(min = 1, max = 200, message = "Danh sách suất chiếu phải có từ 1 đến 200 suất.")
        List<@NotNull(message = "Suất chiếu không được để trống.") @Valid CreateShowtimeRequest> items
) {
}
