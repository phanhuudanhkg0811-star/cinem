package com.example.cinem.identity.dto;

public record JwtTokenPair(
        String accessToken,
        String refreshToken,
        String tokenType,
        long expiresIn
) {
    public static JwtTokenPair of(String accessToken, String refreshToken, long expiresIn) {
        return new JwtTokenPair(accessToken, refreshToken, "Bearer", expiresIn);
    }
}

