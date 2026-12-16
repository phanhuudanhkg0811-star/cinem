package com.example.cinem.identity.service;

import com.example.cinem.common.exception.UnauthorizedException;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Slf4j
@Service
public class GoogleAuthService {

    private final String clientId;
    private final boolean allowMockTokens;
    private final RestClient restClient;

    public record GoogleUserInfo(
            @JsonProperty("sub") String sub,
            @JsonProperty("email") String email,
            @JsonProperty("email_verified") String emailVerified,
            @JsonProperty("name") String name,
            @JsonProperty("picture") String picture,
            @JsonProperty("aud") String aud
    ) {}

    public GoogleAuthService(String clientId) {
        this(clientId, false);
    }

    @Autowired
    public GoogleAuthService(
            @Value("${cinem.google.client-id:cinem-google-client-id-placeholder.apps.googleusercontent.com}") String clientId,
            @Value("${cinem.google.allow-mock-tokens:false}") boolean allowMockTokens) {
        this.clientId = clientId;
        this.allowMockTokens = allowMockTokens;
        this.restClient = RestClient.builder()
                .baseUrl("https://oauth2.googleapis.com")
                .build();
    }

    /**
     * Cryptographically verifies the Google OpenID Connect ID Token via Google's tokeninfo endpoint
     * and extracts verified user identity claims.
     */
    public GoogleUserInfo verifyToken(String idTokenString) {
        if (idTokenString == null || idTokenString.isBlank()) {
            throw new UnauthorizedException("Google ID Token không được để trống.");
        }

        // Mock tokens are only accepted when explicitly enabled for automated/local testing
        if (idTokenString.startsWith("mock-google-token-")) {
            if (!allowMockTokens) {
                log.warn("Rejected mock Google token because cinem.google.allow-mock-tokens is disabled");
                throw new UnauthorizedException("Google ID Token không hợp lệ hoặc đã hết hạn.");
            }
            String mockEmail = idTokenString.replace("mock-google-token-", "") + "@gmail.com";
            return new GoogleUserInfo("mock-sub-" + mockEmail, mockEmail, "true", "Mock Google User", "https://avatar.iran.liara.run/public", clientId);
        }

        try {
            ResponseEntity<GoogleUserInfo> response = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/tokeninfo")
                            .queryParam("id_token", idTokenString)
                            .build())
                    .retrieve()
                    .toEntity(GoogleUserInfo.class);

            GoogleUserInfo info = response.getBody();
            if (info == null || info.email() == null) {
                throw new UnauthorizedException("Google ID Token không hợp lệ hoặc đã hết hạn.");
            }

            if (!"true".equalsIgnoreCase(info.emailVerified())) {
                throw new UnauthorizedException("Email tài khoản Google này chưa được xác minh.");
            }

            // Verify audience matches our Client ID if not placeholder
            if (!clientId.contains("placeholder") && !clientId.equals(info.aud())) {
                log.warn("Audience mismatch: expected {} but got {}", clientId, info.aud());
                throw new UnauthorizedException("Google ID Token không dành cho ứng dụng này (Audience mismatch).");
            }

            return info;
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed to verify Google ID token with Google API: {}", ex.getMessage());
            throw new UnauthorizedException("Không thể xác thực Google ID Token với Google: " + ex.getMessage());
        }
    }
}
