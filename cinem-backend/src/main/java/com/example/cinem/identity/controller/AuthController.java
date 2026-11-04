package com.example.cinem.identity.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthCustomer;
import com.example.cinem.identity.dto.*;
import com.example.cinem.identity.service.AuthenticationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationService authenticationService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authenticationService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đăng ký tài khoản thành viên thành công.", response));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authenticationService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập thành công.", response));
    }

    @PostMapping("/google")
    public ResponseEntity<ApiResponse<AuthResponse>> loginWithGoogle(@Valid @RequestBody GoogleLoginRequest request) {
        AuthResponse response = authenticationService.loginWithGoogle(request);
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập qua Google thành công.", response));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<JwtTokenPair>> refreshToken(@Valid @RequestBody RefreshTokenRequest request) {
        JwtTokenPair tokenPair = authenticationService.refreshToken(request);
        return ResponseEntity.ok(ApiResponse.ok("Cấp mới Access Token thành công.", tokenPair));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(@RequestBody(required = false) LogoutRequest request) {
        authenticationService.logout(request);
        return ResponseEntity.ok(ApiResponse.ok("Đăng xuất thành công.", null));
    }

    @GetMapping("/me")
    @PreAuthCustomer
    public ResponseEntity<ApiResponse<UserProfileResponse>> getCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal) {
        UserProfileResponse profile = authenticationService.getCurrentUser(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Lấy thông tin tài khoản thành công.", profile));
    }
}

