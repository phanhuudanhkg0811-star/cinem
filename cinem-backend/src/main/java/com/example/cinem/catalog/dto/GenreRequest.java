package com.example.cinem.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GenreRequest(
        @NotBlank(message = "Tên thể loại không được để trống.")
        @Size(max = 50, message = "Tên thể loại tối đa 50 ký tự.")
        String name
) {
}
