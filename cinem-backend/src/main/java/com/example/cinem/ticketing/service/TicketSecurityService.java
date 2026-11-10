package com.example.cinem.ticketing.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

/**
 * Service to generate and verify cryptographically signed QR payloads for e-tickets.
 * Prevents ticket tampering, forgery, and invalid gate check-ins (UC05 / UC15).
 */
@Service
@Slf4j
public class TicketSecurityService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";

    private final String secretKey;

    public TicketSecurityService(
            @Value("${cinem.security.ticket-secret-key:cinem-secret-ticket-hmac-key-2026-secure-token}") String secretKey
    ) {
        this.secretKey = secretKey;
    }

    public record HmacQrResult(String qrPayload, String hmacSignature) {}

    public record DecodedTicketQr(
            UUID ticketUuid,
            Long showtimeId,
            String seatCode,
            String signature,
            boolean isValid
    ) {}

    /**
     * Generates a signed QR payload:
     * rawData = ticketUuid + "|" + showtimeId + "|" + seatCode
     * signature = HMAC_SHA256(rawData, secretKey)
     * qrPayload = Base64(rawData + "|" + signature)
     */
    public HmacQrResult generateQrPayload(UUID ticketUuid, Long showtimeId, String seatCode) {
        String rawData = ticketUuid.toString() + "|" + showtimeId + "|" + seatCode.trim().toUpperCase();
        String signature = computeHmacSha256(rawData);
        String combined = rawData + "|" + signature;
        String qrPayload = Base64.getEncoder().encodeToString(combined.getBytes(StandardCharsets.UTF_8));

        return new HmacQrResult(qrPayload, signature);
    }

    /**
     * Verifies that the QR payload is authentic and was issued by Cinem without tampering.
     */
    public boolean verifyQrPayload(String qrPayload) {
        DecodedTicketQr decoded = decodeQrPayload(qrPayload);
        return decoded != null && decoded.isValid();
    }

    /**
     * Decodes and validates the QR payload string.
     */
    public DecodedTicketQr decodeQrPayload(String qrPayload) {
        if (qrPayload == null || qrPayload.isBlank()) {
            return null;
        }

        try {
            byte[] decodedBytes = Base64.getDecoder().decode(qrPayload.trim());
            String combined = new String(decodedBytes, StandardCharsets.UTF_8);
            String[] parts = combined.split("\\|");

            if (parts.length != 4) {
                log.warn("Invalid QR payload segment count: {}", parts.length);
                return null;
            }

            UUID ticketUuid = UUID.fromString(parts[0]);
            Long showtimeId = Long.parseLong(parts[1]);
            String seatCode = parts[2].trim().toUpperCase();
            String providedSignature = parts[3].trim();

            String rawData = ticketUuid + "|" + showtimeId + "|" + seatCode;
            String expectedSignature = computeHmacSha256(rawData);

            // Constant-time equality check to prevent timing attacks
            boolean isValid = MessageDigest.isEqual(
                    expectedSignature.getBytes(StandardCharsets.UTF_8),
                    providedSignature.getBytes(StandardCharsets.UTF_8)
            );

            return new DecodedTicketQr(ticketUuid, showtimeId, seatCode, providedSignature, isValid);
        } catch (Exception e) {
            log.error("Failed to decode QR payload: {}", e.getMessage());
            return null;
        }
    }

    private String computeHmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            SecretKeySpec secretKeySpec = new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM);
            mac.init(secretKeySpec);
            byte[] hmacBytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hmacBytes);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to calculate HMAC-SHA256 signature", e);
        }
    }
}
