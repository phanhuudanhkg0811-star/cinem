package com.example.cinem.identity.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Email không được để trống")
        @Email(message = "Email không đúng định dạng")
        String email,

        @NotBlank(message = "Mật khẩu không được để trống")
        String password,

        Boolean rememberMe
) {
    public LoginRequest(String email, String password) {
        this(email, password, null);
    }

    // Existing clients that do not send a choice retain their previous behavior.
    public boolean shouldRemember() {
        return !Boolean.FALSE.equals(rememberMe);
    }
}

