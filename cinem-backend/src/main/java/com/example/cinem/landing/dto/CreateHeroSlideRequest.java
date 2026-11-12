package com.example.cinem.landing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateHeroSlideRequest(
        @Size(max = 100, message = "Nhãn tiêu đề tối đa 100 ký tự")
        String kind,

        @NotBlank(message = "Loại slide không được để trống")
        @Pattern(regexp = "^(MOVIE|PROMOTION|CUSTOM)$", message = "Loại slide phải là MOVIE, PROMOTION hoặc CUSTOM")
        String slideType,

        Long movieId,

        Long couponId,

        @Size(max = 200, message = "Tiêu đề tùy chọn tối đa 200 ký tự")
        String customTitle,

        @Size(max = 200, message = "Phụ đề tùy chọn tối đa 200 ký tự")
        String customSubtitle,

        String customDescription,

        @Size(max = 500, message = "Đường dẫn ảnh tùy chọn tối đa 500 ký tự")
        String customImageUrl,

        @Size(max = 100, message = "Nhãn nút bấm tối đa 100 ký tự")
        String customCtaLabel,

        @Size(max = 255, message = "Đường dẫn liên kết tối đa 255 ký tự")
        String customCtaUrl,

        Integer displayOrder,

        Boolean isActive
) {
}
