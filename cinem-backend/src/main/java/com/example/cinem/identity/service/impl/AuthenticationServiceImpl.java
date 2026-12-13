package com.example.cinem.identity.service.impl;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.common.exception.UnauthorizedException;
import com.example.cinem.common.security.JwtTokenProvider;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.identity.dto.*;
import com.example.cinem.identity.entity.AuthProvider;
import com.example.cinem.identity.entity.Gender;
import com.example.cinem.identity.entity.RefreshToken;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.entity.UserStatus;
import com.example.cinem.identity.repository.RefreshTokenRepository;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.identity.service.AuthenticationService;
import com.example.cinem.identity.service.GoogleAuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthenticationServiceImpl implements AuthenticationService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final GoogleAuthService googleAuthService;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new ConflictException("Email '" + request.email() + "' đã được sử dụng trong hệ thống.");
        }

        User user = User.builder()
                .email(request.email().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(request.password()))
                .fullName(request.fullName().trim())
                .phoneNumber(request.phoneNumber().trim())
                .dateOfBirth(request.dateOfBirth())
                .gender(request.gender())
                .preferredCinemaId(request.preferredCinemaId())
                .role(Role.ROLE_CUSTOMER)
                .status(UserStatus.ACTIVE)
                .authProvider(AuthProvider.LOCAL)
                .build();

        User savedUser = userRepository.save(user);
        log.info("Registered new local customer account with email: {}", savedUser.getEmail());

        return createAuthResponse(savedUser);
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("Email hoặc mật khẩu không chính xác."));

        if (user.getPasswordHash() == null && user.getAuthProvider() == AuthProvider.GOOGLE) {
            throw new BadRequestException("Tài khoản này được đăng ký bằng Google. Vui lòng chọn 'Tiếp tục với Google'.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Email hoặc mật khẩu không chính xác.");
        }

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ForbiddenException("Tài khoản của bạn đã bị khóa hoặc tạm dừng (" + user.getStatus() + ").");
        }

        log.info("User {} logged in successfully via Local authentication", user.getEmail());
        return createAuthResponse(user, request.shouldRemember());
    }

    @Override
    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        GoogleAuthService.GoogleUserInfo info = googleAuthService.verifyToken(request.idToken());

        String email = info.email().trim().toLowerCase();
        String googleSub = info.sub();
        String name = info.name();
        String picture = info.picture();

        Optional<User> existingUserOpt = userRepository.findByAuthProviderAndProviderId(AuthProvider.GOOGLE, googleSub);

        User user;
        if (existingUserOpt.isPresent()) {
            user = existingUserOpt.get();
            if (user.getStatus() != UserStatus.ACTIVE) {
                throw new ForbiddenException("Tài khoản của bạn đã bị khóa hoặc tạm dừng (" + user.getStatus() + ").");
            }
            if (picture != null && !picture.equals(user.getAvatarUrl())) {
                user.setAvatarUrl(picture);
                user = userRepository.save(user);
            }
        } else {
            Optional<User> userByEmailOpt = userRepository.findByEmail(email);
            if (userByEmailOpt.isPresent()) {
                // Link existing local user account to Google
                user = userByEmailOpt.get();
                if (user.getStatus() != UserStatus.ACTIVE) {
                    throw new ForbiddenException("Tài khoản của bạn đã bị khóa hoặc tạm dừng (" + user.getStatus() + ").");
                }
                user.setAuthProvider(AuthProvider.GOOGLE);
                user.setProviderId(googleSub);
                if (picture != null) user.setAvatarUrl(picture);
                user = userRepository.save(user);
                log.info("Linked existing user {} with Google OpenID subject {}", email, googleSub);
            } else {
                // Auto-provision new customer account from Google OpenID
                user = User.builder()
                        .email(email)
                        .fullName(name != null && !name.isBlank() ? name : email.split("@")[0])
                        .passwordHash(null)
                        .avatarUrl(picture)
                        .authProvider(AuthProvider.GOOGLE)
                        .providerId(googleSub)
                        .role(Role.ROLE_CUSTOMER)
                        .status(UserStatus.ACTIVE)
                        .build();

                user = userRepository.save(user);
                log.info("Auto-provisioned new user from Google OpenID: {}", email);
            }
        }

        return createAuthResponse(user);
    }

    @Override
    @Transactional
    public JwtTokenPair refreshToken(RefreshTokenRequest request) {
        String tokenHash = hashToken(request.refreshToken());
        RefreshToken token = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new UnauthorizedException("Phiên làm việc không tồn tại hoặc đã hết hạn."));

        if (token.isRevoked() || token.isExpired()) {
            // Security defense: Token reuse detection -> Revoke all tokens for this user
            refreshTokenRepository.revokeAllUserTokens(token.getUser());
            log.warn("Potential token reuse attack detected for user: {}", token.getUser().getEmail());
            throw new UnauthorizedException("Refresh token không hợp lệ hoặc đã bị thu hồi.");
        }

        User user = token.getUser();
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ForbiddenException("Tài khoản của bạn đã bị khóa hoặc tạm dừng.");
        }

        // Token rotation: Revoke old token and issue new token
        token.setRevoked(true);
        refreshTokenRepository.save(token);

        UserPrincipal principal = UserPrincipal.create(user);
        String newAccessToken = tokenProvider.generateAccessToken(principal);
        String rawNewRefreshToken = tokenProvider.generateRawRefreshToken();

        saveRefreshToken(user, rawNewRefreshToken, token.isRememberMe());

        return JwtTokenPair.of(newAccessToken, rawNewRefreshToken, tokenProvider.getAccessTokenExpirationSeconds(), token.isRememberMe());
    }

    @Override
    @Transactional
    public void logout(LogoutRequest request) {
        if (request != null && request.refreshToken() != null && !request.refreshToken().isBlank()) {
            String tokenHash = hashToken(request.refreshToken());
            refreshTokenRepository.findByTokenHash(tokenHash).ifPresent(token -> {
                token.setRevoked(true);
                refreshTokenRepository.save(token);
                log.info("Revoked refresh token on logout for user {}", token.getUser().getEmail());
            });
        }
    }

    @Override
    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin người dùng với ID: " + userId));
        return UserProfileResponse.from(user);
    }

    @Override
    @Transactional
    public UserProfileResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin người dùng với ID: " + userId));

        user.setFullName(request.fullName().trim());
        if (request.phoneNumber() != null) {
            user.setPhoneNumber(request.phoneNumber().trim());
        }
        if (request.avatarUrl() != null && !request.avatarUrl().isBlank()) {
            user.setAvatarUrl(request.avatarUrl().trim());
        }
        if (request.dateOfBirth() != null) {
            user.setDateOfBirth(request.dateOfBirth());
        }
        if (request.gender() != null) {
            user.setGender(request.gender());
        }

        User updatedUser = userRepository.save(user);
        log.info("User profile updated successfully for userId: {}", userId);
        return UserProfileResponse.from(updatedUser);
    }

    private AuthResponse createAuthResponse(User user) {
        return createAuthResponse(user, true);
    }

    private AuthResponse createAuthResponse(User user, boolean rememberMe) {
        UserPrincipal principal = UserPrincipal.create(user);
        String accessToken = tokenProvider.generateAccessToken(principal);
        String rawRefreshToken = tokenProvider.generateRawRefreshToken();

        saveRefreshToken(user, rawRefreshToken, rememberMe);

        return AuthResponse.of(
                accessToken,
                rawRefreshToken,
                tokenProvider.getAccessTokenExpirationSeconds(),
                UserProfileResponse.from(user)
        );
    }

    private void saveRefreshToken(User user, String rawRefreshToken, boolean rememberMe) {
        String tokenHash = hashToken(rawRefreshToken);
        Instant expiresAt = Instant.now().plusMillis(tokenProvider.getRefreshTokenExpirationMs());

        RefreshToken refreshToken = new RefreshToken(user, tokenHash, expiresAt, rememberMe);
        refreshTokenRepository.save(refreshToken);
    }

    private String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not available", e);
        }
    }
}
