package com.example.cinem.ticketing.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class TicketSecurityServiceTest {

    private TicketSecurityService ticketSecurityService;

    @BeforeEach
    void setUp() {
        ticketSecurityService = new TicketSecurityService("test-secret-key-1234567890-test-key");
    }

    @Test
    @DisplayName("Should generate valid signed QR payload and verify successfully")
    void testGenerateAndVerify() {
        UUID ticketUuid = UUID.randomUUID();
        Long showtimeId = 100L;
        String seatCode = "C05";

        TicketSecurityService.HmacQrResult result = ticketSecurityService.generateQrPayload(ticketUuid, showtimeId, seatCode);

        assertThat(result.qrPayload()).isNotNull().isNotBlank();
        assertThat(result.hmacSignature()).isNotNull().hasSize(64); // 256 bits = 64 hex chars

        // Verify authenticity
        boolean isValid = ticketSecurityService.verifyQrPayload(result.qrPayload());
        assertThat(isValid).isTrue();

        // Decode contents
        TicketSecurityService.DecodedTicketQr decoded = ticketSecurityService.decodeQrPayload(result.qrPayload());
        assertThat(decoded).isNotNull();
        assertThat(decoded.ticketUuid()).isEqualTo(ticketUuid);
        assertThat(decoded.showtimeId()).isEqualTo(showtimeId);
        assertThat(decoded.seatCode()).isEqualTo("C05");
        assertThat(decoded.isValid()).isTrue();
    }

    @Test
    @DisplayName("Should detect and reject tampered QR payload when seat code is modified")
    void testTamperedSeatCode() {
        UUID ticketUuid = UUID.randomUUID();
        Long showtimeId = 100L;
        String originalSeat = "C05";

        TicketSecurityService.HmacQrResult original = ticketSecurityService.generateQrPayload(ticketUuid, showtimeId, originalSeat);

        // Attacker decodes and changes seat from C05 (Standard) to A01 (VIP), keeping same signature
        String tamperedRaw = ticketUuid + "|" + showtimeId + "|A01|" + original.hmacSignature();
        String tamperedPayload = Base64.getEncoder().encodeToString(tamperedRaw.getBytes(StandardCharsets.UTF_8));

        // Verification must FAIL!
        boolean isValid = ticketSecurityService.verifyQrPayload(tamperedPayload);
        assertThat(isValid).isFalse();
    }

    @Test
    @DisplayName("Should return false for malformed or empty payloads")
    void testMalformedPayload() {
        assertThat(ticketSecurityService.verifyQrPayload("")).isFalse();
        assertThat(ticketSecurityService.verifyQrPayload(null)).isFalse();
        assertThat(ticketSecurityService.verifyQrPayload("not-a-valid-base64")).isFalse();
        assertThat(ticketSecurityService.verifyQrPayload(Base64.getEncoder().encodeToString("too|few|parts".getBytes()))).isFalse();
    }
}
