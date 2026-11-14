package com.example.cinem.revenue.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record PromotionCampaignRequest(
        @NotBlank(message = "Tên chiến dịch không được để trống")
        @Size(max = 150, message = "Tên chiến dịch tối đa 150 ký tự")
        String campaignName,

        @NotBlank(message = "Mã voucher không được để trống")
        @Size(min = 3, max = 50, message = "Mã voucher phải từ 3 đến 50 ký tự")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Mã voucher chỉ gồm chữ cái, số, dấu gạch ngang hoặc gạch dưới")
        String code,

        @Size(max = 255, message = "Mô tả tối đa 255 ký tự")
        String description,

        @NotBlank(message = "Loại giảm giá không được để trống")
        String discountType,

        @NotNull(message = "Giá trị giảm không được để trống")
        @Min(value = 1, message = "Giá trị giảm phải lớn hơn 0")
        Integer discountValue,

        @Min(value = 0, message = "Giá trị đơn tối thiểu không được âm")
        Integer minOrderAmount,

        @Min(value = 1, message = "Mức giảm tối đa phải lớn hơn 0")
        Integer maxDiscountAmount,

        Instant startsAt,

        @NotNull(message = "Thời gian kết thúc không được để trống")
        Instant expiresAt,

        @Min(value = 1, message = "Giới hạn lượt sử dụng phải lớn hơn 0")
        Integer usageLimit,

        String applicableChannels,

        @Size(max = 500, message = "Đường dẫn ảnh banner tối đa 500 ký tự")
        String bannerUrl,

        Boolean isFeaturedHero,

        Integer displayOrder
) {
}

