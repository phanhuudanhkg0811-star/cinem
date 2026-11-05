package com.example.cinem.engagement.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateReviewRequest(
        @NotNull(message = "Số sao đánh giá không được để trống")
        @Min(value = 1, message = "Số sao tối thiểu là 1 sao")
        @Max(value = 5, message = "Số sao tối đa là 5 sao")
        Integer ratingStars,

        @NotBlank(message = "Nội dung cảm nghĩ không được để trống")
        @Size(min = 10, max = 1000, message = "Nội dung đánh giá phải từ 10 đến 1000 ký tự")
        String reviewText
) {
}

