package com.example.cinem.identity.controller;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthCustomer;
import com.example.cinem.common.service.RedisRateLimiterService;
import com.example.cinem.identity.dto.*;
import com.example.cinem.identity.service.AuthenticationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final String REFRESH_TOKEN_COOKIE_NAME = "refreshToken";

    private final AuthenticationService authenticationService;
    private final RedisRateLimiterService rateLimiterService;

    @Value("${cinem.jwt.refresh-token-expiration-ms:604800000}")
    private long refreshTokenExpirationMs;

    @Value("${cinem.jwt.cookie.secure:false}")
    private boolean cookieSecure;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authenticationService.register(request);
        ResponseCookie cookie = createRefreshTokenCookie(response.refreshToken());

        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.ok("Đăng ký tài khoản thành viên thành công.", response));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        rateLimiterService.checkLoginLimit(httpRequest);
        AuthResponse response = authenticationService.login(request);
        ResponseCookie cookie = createRefreshTokenCookie(response.refreshToken(), request.shouldRemember());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.ok("Đăng nhập thành công.", response));
    }

    @PostMapping("/google")
    public ResponseEntity<ApiResponse<AuthResponse>> loginWithGoogle(@Valid @RequestBody GoogleLoginRequest request) {
        AuthResponse response = authenticationService.loginWithGoogle(request);
        ResponseCookie cookie = createRefreshTokenCookie(response.refreshToken());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.ok("Đăng nhập qua Google thành công.", response));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<JwtTokenPair>> refreshToken(
            @CookieValue(name = REFRESH_TOKEN_COOKIE_NAME, required = false) String cookieRefreshToken,
            @RequestBody(required = false) RefreshTokenRequest requestBody) {

        String token = (cookieRefreshToken != null && !cookieRefreshToken.isBlank())
                ? cookieRefreshToken
                : (requestBody != null ? requestBody.refreshToken() : null);

        if (token == null || token.isBlank()) {
            throw new BadRequestException("Không tìm thấy Refresh Token. Vui lòng đăng nhập lại.");
        }

        JwtTokenPair tokenPair = authenticationService.refreshToken(new RefreshTokenRequest(token));
        ResponseCookie cookie = createRefreshTokenCookie(tokenPair.refreshToken(), tokenPair.rememberMe());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.ok("Cấp mới Access Token thành công.", tokenPair));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = REFRESH_TOKEN_COOKIE_NAME, required = false) String cookieRefreshToken,
            @RequestBody(required = false) LogoutRequest requestBody) {

        String token = (cookieRefreshToken != null && !cookieRefreshToken.isBlank())
                ? cookieRefreshToken
                : (requestBody != null ? requestBody.refreshToken() : null);

        if (token != null && !token.isBlank()) {
            authenticationService.logout(new LogoutRequest(token));
        }

        ResponseCookie deleteCookie = createDeleteRefreshTokenCookie();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, deleteCookie.toString())
                .body(ApiResponse.ok("Đăng xuất thành công.", null));
    }

    @GetMapping("/me")
    @PreAuthCustomer
    public ResponseEntity<ApiResponse<UserProfileResponse>> getCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal) {
        UserProfileResponse profile = authenticationService.getCurrentUser(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Lấy thông tin tài khoản thành công.", profile));
    }

    @PutMapping("/me")
    @PreAuthCustomer
    public ResponseEntity<ApiResponse<UserProfileResponse>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        UserProfileResponse profile = authenticationService.updateProfile(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật thông tin tài khoản thành công.", profile));
    }

    private ResponseCookie createRefreshTokenCookie(String refreshToken) {
        return createRefreshTokenCookie(refreshToken, true);
    }

    private ResponseCookie createRefreshTokenCookie(String refreshToken, boolean rememberMe) {
        return ResponseCookie.from(REFRESH_TOKEN_COOKIE_NAME, refreshToken)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/api/v1/auth")
                .maxAge(rememberMe ? refreshTokenExpirationMs / 1000 : -1)
                .sameSite("Lax")
                .build();
    }

    private ResponseCookie createDeleteRefreshTokenCookie() {
        return ResponseCookie.from(REFRESH_TOKEN_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/api/v1/auth")
                .maxAge(0)
                .sameSite("Lax")
                .build();
    }
}
