package com.example.cinem.identity.controller;

import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.GlobalExceptionHandler;
import com.example.cinem.common.exception.TooManyRequestsException;
import com.example.cinem.common.service.RedisRateLimiterService;
import com.example.cinem.identity.dto.*;
import com.example.cinem.identity.entity.AuthProvider;
import com.example.cinem.identity.entity.Gender;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;
import com.example.cinem.identity.service.AuthenticationService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.time.LocalDate;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthenticationService authenticationService;

    @Mock
    private RedisRateLimiterService rateLimiterService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        AuthController controller = new AuthController(authenticationService, rateLimiterService);
        ReflectionTestUtils.setField(controller, "refreshTokenExpirationMs", 604800000L);
        ReflectionTestUtils.setField(controller, "cookieSecure", false);

        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private AuthResponse sampleAuthResponse() {
        UserProfileResponse profile = new UserProfileResponse(
                1L,
                "customer@cinem.vn",
                "Nguyen Van A",
                "0912345678",
                Role.ROLE_CUSTOMER,
                UserStatus.ACTIVE,
                AuthProvider.LOCAL,
                null,
                LocalDate.of(2000, 1, 1),
                Gender.MALE,
                1L,
                Instant.now()
        );
        return AuthResponse.of("jwt-access-123", "jwt-refresh-456", 900L, profile);
    }

    @Test
    @DisplayName("POST /v1/auth/register returns 201 Created and refresh cookie on valid input")
    void register_validPayload_returns201() throws Exception {
        when(authenticationService.register(any(RegisterRequest.class))).thenReturn(sampleAuthResponse());

        String json = """
                {
                  "fullName": "Nguyen Van A",
                  "email": "customer@cinem.vn",
                  "password": "Password@123",
                  "phoneNumber": "0912345678",
                  "dateOfBirth": "2000-01-01",
                  "gender": "MALE",
                  "preferredCinemaId": 1
                }
                """;

        mockMvc.perform(post("/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andExpect(header().string("Set-Cookie", containsString("refreshToken=jwt-refresh-456")))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.refreshToken").doesNotExist())
                .andExpect(jsonPath("$.data.user.role").value("ROLE_CUSTOMER"));
    }

    @Test
    @DisplayName("POST /v1/auth/register returns 409 Conflict when email already exists")
    void register_duplicateEmail_returns409() throws Exception {
        when(authenticationService.register(any(RegisterRequest.class)))
                .thenThrow(new ConflictException("Email đã được sử dụng."));

        String json = """
                {
                  "fullName": "Nguyen Van A",
                  "email": "customer@cinem.vn",
                  "password": "Password@123",
                  "phoneNumber": "0912345678",
                  "dateOfBirth": "2000-01-01"
                }
                """;

        mockMvc.perform(post("/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Email đã được sử dụng."));
    }

    @Test
    @DisplayName("POST /v1/auth/login returns 200 OK on valid credentials")
    void login_validCredentials_returns200() throws Exception {
        when(authenticationService.login(any(LoginRequest.class))).thenReturn(sampleAuthResponse());

        String json = """
                {
                  "email": "customer@cinem.vn",
                  "password": "Password@123"
                }
                """;

        mockMvc.perform(post("/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isOk())
                .andExpect(header().string("Set-Cookie", containsString("refreshToken=jwt-refresh-456")))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").value("jwt-access-123"))
                .andExpect(jsonPath("$.data.refreshToken").doesNotExist());
    }

    @Test
    void loginRememberMe_setsCookieLifetimeAccordingToChoice() throws Exception {
        when(authenticationService.login(any(LoginRequest.class))).thenReturn(sampleAuthResponse());

        for (boolean rememberMe : new boolean[] {false, true}) {
            String json = """
                    {"email": "customer@cinem.vn", "password": "Password@123", "rememberMe": %s}
                    """.formatted(rememberMe);
            mockMvc.perform(post("/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Set-Cookie", containsString("HttpOnly")))
                    .andExpect(header().string("Set-Cookie", containsString("SameSite=Lax")))
                    .andExpect(header().string("Set-Cookie",
                            rememberMe ? containsString("Max-Age=604800") : not(containsString("Max-Age"))));
        }
    }

    @Test
    void rotation_retainsCookieLifetimeWithoutReadingAnotherClientChoice() throws Exception {
        for (boolean rememberMe : new boolean[] {false, true}) {
            when(authenticationService.refreshToken(any(RefreshTokenRequest.class)))
                    .thenReturn(JwtTokenPair.of("new-access", "new-refresh", 900, rememberMe));
            mockMvc.perform(post("/v1/auth/refresh").cookie(new Cookie("refreshToken", "old-refresh")))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Set-Cookie", containsString("refreshToken=new-refresh")))
                    .andExpect(header().string("Set-Cookie",
                            rememberMe ? containsString("Max-Age=604800") : not(containsString("Max-Age"))))
                    .andExpect(jsonPath("$.data.refreshToken").doesNotExist())
                    .andExpect(jsonPath("$.data.rememberMe").doesNotExist());
        }
    }

    @Test
    @DisplayName("POST /v1/auth/login returns 401 Unauthorized on wrong password")
    void login_wrongPassword_returns401() throws Exception {
        when(authenticationService.login(any(LoginRequest.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        String json = """
                {
                  "email": "customer@cinem.vn",
                  "password": "WrongPassword"
                }
                """;

        mockMvc.perform(post("/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Email hoặc mật khẩu không chính xác."));
    }

    @Test
    @DisplayName("POST /v1/auth/login returns 400 Bad Request when email or password blank")
    void login_blankFields_returns400() throws Exception {
        String json = """
                {
                  "email": "",
                  "password": ""
                }
                """;

        mockMvc.perform(post("/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data.email").exists())
                .andExpect(jsonPath("$.data.password").exists());
    }

    @Test
    @DisplayName("Plan 08: POST /v1/auth/login returns 429 Too Many Requests with Retry-After when rate limit exceeded")
    void login_rateLimitExceeded_returns429() throws Exception {
        doThrow(new TooManyRequestsException("Bạn đã gửi quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau 42 giây.", 42L))
                .when(rateLimiterService).checkLoginLimit(any());

        String json = """
                {
                  "email": "customer@cinem.vn",
                  "password": "Password@123"
                }
                """;

        mockMvc.perform(post("/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "42"))
                .andExpect(jsonPath("$.success").value(false));
    }
}
