package com.example.cinem.identity.service;

import com.example.cinem.identity.dto.*;

public interface AuthenticationService {

    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    AuthResponse loginWithGoogle(GoogleLoginRequest request);

    JwtTokenPair refreshToken(RefreshTokenRequest request);

    void logout(LogoutRequest request);

    UserProfileResponse getCurrentUser(Long userId);

    UserProfileResponse updateProfile(Long userId, UpdateProfileRequest request);
}

