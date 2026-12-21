package com.example.cinem.identity.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;

public record JwtTokenPair(
        String accessToken,
        @JsonIgnore String refreshToken,
        String tokenType,
        long expiresIn,
        @JsonIgnore boolean rememberMe
) {
    public static JwtTokenPair of(String accessToken, String refreshToken, long expiresIn) {
        return of(accessToken, refreshToken, expiresIn, true);
    }

    public static JwtTokenPair of(String accessToken, String refreshToken, long expiresIn, boolean rememberMe) {
        return new JwtTokenPair(accessToken, refreshToken, "Bearer", expiresIn, rememberMe);
    }
}

