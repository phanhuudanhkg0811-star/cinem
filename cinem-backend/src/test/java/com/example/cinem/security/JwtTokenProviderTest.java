package com.example.cinem.security;

import com.example.cinem.common.security.JwtTokenProvider;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider tokenProvider;

    @BeforeEach
    void setUp() {
        String testSecret = "myVeryLongAndSecureTestSecretKeyForTestingJwtAuthentication1234567890";
        long accessExp = 900000; // 15 mins
        long refreshExp = 604800000; // 7 days
        tokenProvider = new JwtTokenProvider(testSecret, accessExp, refreshExp);
    }

    @Test
    @DisplayName("Should successfully generate and validate Access Token")
    void shouldGenerateAndValidateToken() {
        UserPrincipal principal = UserPrincipal.builder()
                .id(100L)
                .email("test@example.com")
                .fullName("Test User")
                .role(Role.ROLE_CUSTOMER)
                .status(UserStatus.ACTIVE)
                .authorities(Collections.singletonList(new SimpleGrantedAuthority(Role.ROLE_CUSTOMER.name())))
                .build();

        String token = tokenProvider.generateAccessToken(principal);

        assertNotNull(token);
        assertTrue(tokenProvider.validateToken(token));
        assertEquals(100L, tokenProvider.getUserIdFromToken(token));
    }

    @Test
    @DisplayName("Should reject invalid or tampered token")
    void shouldRejectInvalidToken() {
        String invalidToken = "invalid.token.payload";
        assertFalse(tokenProvider.validateToken(invalidToken));
    }

    @Test
    @DisplayName("Should generate random raw refresh token")
    void shouldGenerateRawRefreshToken() {
        String r1 = tokenProvider.generateRawRefreshToken();
        String r2 = tokenProvider.generateRawRefreshToken();

        assertNotNull(r1);
        assertNotNull(r2);
        assertNotEquals(r1, r2);
    }
}

