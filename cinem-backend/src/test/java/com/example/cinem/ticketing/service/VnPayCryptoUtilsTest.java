package com.example.cinem.ticketing.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class VnPayCryptoUtilsTest {

    private static final String SECRET_KEY = "TEST_SECRET_KEY_123";

    @Test
    @DisplayName("hmacSHA512 produces consistent hex output")
    void testHmacSha512Consistent() {
        String data = "amount=10000000&orderInfo=Test";
        String hash1 = VnPayCryptoUtils.hmacSHA512(SECRET_KEY, data);
        String hash2 = VnPayCryptoUtils.hmacSHA512(SECRET_KEY, data);

        assertThat(hash1).isNotEmpty();
        assertThat(hash1).isEqualTo(hash2);
        assertThat(hash1).hasSize(128); // SHA-512 hex is 128 chars
    }

    @Test
    @DisplayName("buildHashData sorts keys alphabetically")
    void testBuildHashDataSorting() {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Amount", "100000");
        params.put("vnp_Command", "pay");

        String hashData = VnPayCryptoUtils.buildHashData(params);
        assertThat(hashData).isEqualTo("vnp_Amount=100000&vnp_Command=pay&vnp_Version=2.1.0");
    }

    @Test
    @DisplayName("verifyChecksum verifies valid hash and rejects invalid hash")
    void testVerifyChecksum() {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_Amount", "5000000");
        params.put("vnp_TxnRef", "CNM-20261110-ABCD1234");
        params.put("vnp_ResponseCode", "00");

        String hashData = VnPayCryptoUtils.buildHashData(params);
        String correctHash = VnPayCryptoUtils.hmacSHA512(SECRET_KEY, hashData);

        // Copy params and add hash
        Map<String, String> callbackParams = new HashMap<>(params);
        callbackParams.put("vnp_SecureHash", correctHash);

        assertThat(VnPayCryptoUtils.verifyChecksum(callbackParams, SECRET_KEY)).isTrue();

        // Tamper with data
        callbackParams.put("vnp_Amount", "9999999");
        assertThat(VnPayCryptoUtils.verifyChecksum(callbackParams, SECRET_KEY)).isFalse();
    }
}

