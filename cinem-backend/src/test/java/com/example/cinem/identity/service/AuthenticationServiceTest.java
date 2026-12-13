package com.example.cinem.identity.service;

import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.security.JwtTokenProvider;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.identity.dto.AuthResponse;
import com.example.cinem.identity.dto.LoginRequest;
import com.example.cinem.identity.dto.RegisterRequest;
import com.example.cinem.identity.dto.RefreshTokenRequest;
import com.example.cinem.identity.entity.RefreshToken;
import com.example.cinem.identity.entity.AuthProvider;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.entity.UserStatus;
import com.example.cinem.identity.repository.RefreshTokenRepository;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.identity.service.impl.AuthenticationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthenticationServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider tokenProvider;

    @Mock
    private GoogleAuthService googleAuthService;

    @InjectMocks
    private AuthenticationServiceImpl authenticationService;

    private User sampleUser;

    @BeforeEach
    void setUp() {
        sampleUser = User.builder()
                .id(1L)
                .email("user@example.com")
                .passwordHash("hashedPassword123")
                .fullName("Nguyen Van A")
                .phoneNumber("0912345678")
                .dateOfBirth(LocalDate.of(2000, 1, 1))
                .role(Role.ROLE_CUSTOMER)
                .status(UserStatus.ACTIVE)
                .authProvider(AuthProvider.LOCAL)
                .build();
    }

    @Test
    @DisplayName("Should successfully register a new local user")
    void shouldRegisterNewUser() {
        RegisterRequest request = new RegisterRequest(
                "Nguyen Van A",
                "user@example.com",
                "Password@123",
                "0912345678",
                LocalDate.of(2000, 1, 1),
                null,
                null
        );

        when(userRepository.existsByEmail("user@example.com")).thenReturn(false);
        when(passwordEncoder.encode(any())).thenReturn("hashedPassword123");
        when(userRepository.save(any(User.class))).thenReturn(sampleUser);
        when(tokenProvider.generateAccessToken(any(UserPrincipal.class))).thenReturn("mock-access-token");
        when(tokenProvider.generateRawRefreshToken()).thenReturn("mock-refresh-token");
        when(tokenProvider.getAccessTokenExpirationSeconds()).thenReturn(900L);

        AuthResponse response = authenticationService.register(request);

        assertNotNull(response);
        assertEquals("mock-access-token", response.accessToken());
        assertEquals("mock-refresh-token", response.refreshToken());
        assertEquals("user@example.com", response.user().email());
        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    @DisplayName("Should throw ConflictException when registering duplicate email")
    void shouldThrowConflictWhenDuplicateEmail() {
        RegisterRequest request = new RegisterRequest(
                "Nguyen Van A",
                "user@example.com",
                "Password@123",
                "0912345678",
                LocalDate.of(2000, 1, 1),
                null,
                null
        );

        when(userRepository.existsByEmail("user@example.com")).thenReturn(true);

        assertThrows(ConflictException.class, () -> authenticationService.register(request));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should successfully login with valid credentials")
    void shouldLoginSuccessfully() {
        LoginRequest request = new LoginRequest("user@example.com", "Password@123");

        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("Password@123", "hashedPassword123")).thenReturn(true);
        when(tokenProvider.generateAccessToken(any(UserPrincipal.class))).thenReturn("mock-access-token");
        when(tokenProvider.generateRawRefreshToken()).thenReturn("mock-refresh-token");

        AuthResponse response = authenticationService.login(request);

        assertNotNull(response);
        assertEquals("mock-access-token", response.accessToken());
        assertEquals("user@example.com", response.user().email());
    }

    @Test
    void uncheckedRememberMe_isStoredAndSurvivesRefreshRotation() {
        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("Password@123", "hashedPassword123")).thenReturn(true);
        when(tokenProvider.generateAccessToken(any(UserPrincipal.class))).thenReturn("access", "new-access");
        when(tokenProvider.generateRawRefreshToken()).thenReturn("original", "rotated");
        when(tokenProvider.getRefreshTokenExpirationMs()).thenReturn(604800000L);

        authenticationService.login(new LoginRequest("user@example.com", "Password@123", false));

        ArgumentCaptor<RefreshToken> initial = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(initial.capture());
        RefreshToken sessionOnly = initial.getValue();
        assertFalse(sessionOnly.isRememberMe());
        assertTrue(sessionOnly.getExpiresAt().isAfter(Instant.now()));
        when(refreshTokenRepository.findByTokenHash(sessionOnly.getTokenHash())).thenReturn(Optional.of(sessionOnly));

        var response = authenticationService.refreshToken(new RefreshTokenRequest("original"));

        assertEquals("rotated", response.refreshToken());
        assertFalse(response.rememberMe());
        ArgumentCaptor<RefreshToken> all = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository, times(3)).save(all.capture());
        assertFalse(all.getValue().isRememberMe());
        assertTrue(sessionOnly.isRevoked());
    }

    @Test
    @DisplayName("Should throw BadCredentialsException on invalid password")
    void shouldThrowBadCredentialsOnWrongPassword() {
        LoginRequest request = new LoginRequest("user@example.com", "WrongPassword");

        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("WrongPassword", "hashedPassword123")).thenReturn(false);

        assertThrows(BadCredentialsException.class, () -> authenticationService.login(request));
    }

    @Test
    @DisplayName("Should successfully login with Google and auto-provision user")
    void shouldLoginWithGoogleSuccessfully() {
        com.example.cinem.identity.dto.GoogleLoginRequest request =
                new com.example.cinem.identity.dto.GoogleLoginRequest("valid-google-id-token");

        GoogleAuthService.GoogleUserInfo mockInfo = new GoogleAuthService.GoogleUserInfo(
                "google-sub-12345",
                "googleuser@example.com",
                "true",
                "Google User",
                "https://avatar.example.com/pic.jpg",
                "client-id"
        );

        when(googleAuthService.verifyToken("valid-google-id-token")).thenReturn(mockInfo);
        when(userRepository.findByAuthProviderAndProviderId(AuthProvider.GOOGLE, "google-sub-12345"))
                .thenReturn(Optional.empty());
        when(userRepository.findByEmail("googleuser@example.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            u.setId(99L);
            return u;
        });
        when(tokenProvider.generateAccessToken(any(UserPrincipal.class))).thenReturn("google-jwt-access-token");
        when(tokenProvider.generateRawRefreshToken()).thenReturn("google-refresh-token");

        AuthResponse response = authenticationService.loginWithGoogle(request);

        assertNotNull(response);
        assertEquals("google-jwt-access-token", response.accessToken());
        assertEquals("google-refresh-token", response.refreshToken());
        assertEquals("googleuser@example.com", response.user().email());
        assertEquals(AuthProvider.GOOGLE, response.user().authProvider());
    }
}
