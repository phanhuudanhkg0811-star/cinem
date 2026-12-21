package com.example.cinem.identity.service;

import com.example.cinem.common.exception.UnauthorizedException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GoogleAuthServiceTest {

    private static final String TEST_CLIENT_ID = "test-client-id.apps.googleusercontent.com";

    @Test
    @DisplayName("P2: reject blank or null Google ID tokens")
    void verifyToken_blank_throwsUnauthorized() {
        GoogleAuthService service = new GoogleAuthService(TEST_CLIENT_ID, false);

        assertThatThrownBy(() -> service.verifyToken(null))
                .isInstanceOf(UnauthorizedException.class);
        assertThatThrownBy(() -> service.verifyToken("   "))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    @DisplayName("P2: mock-google-token is rejected when allowMockTokens is false (default)")
    void verifyToken_mockTokenDisabledByDefault_throwsUnauthorized() {
        GoogleAuthService defaultService = new GoogleAuthService(TEST_CLIENT_ID);
        GoogleAuthService explicitDisabled = new GoogleAuthService(TEST_CLIENT_ID, false);

        assertThatThrownBy(() -> defaultService.verifyToken("mock-google-token-attacker"))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("không hợp lệ");
        assertThatThrownBy(() -> explicitDisabled.verifyToken("mock-google-token-admin"))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    @DisplayName("P2: mock-google-token is accepted only when allowMockTokens is explicitly enabled")
    void verifyToken_mockTokenExplicitlyEnabled_returnsMockUserInfo() {
        GoogleAuthService enabledService = new GoogleAuthService(TEST_CLIENT_ID, true);

        GoogleAuthService.GoogleUserInfo info = enabledService.verifyToken("mock-google-token-qauser");

        assertThat(info.email()).isEqualTo("qauser@gmail.com");
        assertThat(info.emailVerified()).isEqualTo("true");
        assertThat(info.aud()).isEqualTo(TEST_CLIENT_ID);
    }
}
