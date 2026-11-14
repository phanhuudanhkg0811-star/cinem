package com.example.cinem.ticketing.service;

import lombok.extern.slf4j.Slf4j;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Slf4j
public class VnPayCryptoUtils {

    private VnPayCryptoUtils() {}

    /**
     * Compute HMAC-SHA512 hex string for a given key and data string.
     */
    public static String hmacSHA512(String key, String data) {
        try {
            if (key == null || data == null) {
                throw new IllegalArgumentException("Key and data must not be null");
            }
            Mac hmac512 = Mac.getInstance("HmacSHA512");
            SecretKeySpec secretKey = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512");
            hmac512.init(secretKey);
            byte[] result = hmac512.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(2 * result.length);
            for (byte b : result) {
                sb.append(String.format("%02x", b & 0xff));
            }
            return sb.toString();
        } catch (Exception ex) {
            log.error("Error computing HMAC-SHA512", ex);
            throw new IllegalStateException("Failed to calculate HMAC-SHA512", ex);
        }
    }

    /**
     * Build hash data and raw query string according to VNPAY specifications.
     * All parameters are sorted alphabetically by key.
     */
    public static String buildHashData(Map<String, String> params) {
        List<String> fieldNames = new ArrayList<>(params.keySet());
        Collections.sort(fieldNames);

        StringBuilder hashData = new StringBuilder();
        try {
            Iterator<String> itr = fieldNames.iterator();
            while (itr.hasNext()) {
                String fieldName = itr.next();
                String fieldValue = params.get(fieldName);
                if ((fieldValue != null) && (!fieldValue.isEmpty())) {
                    hashData.append(fieldName);
                    hashData.append('=');
                    hashData.append(URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII.toString()));
                    if (itr.hasNext()) {
                        hashData.append('&');
                    }
                }
            }
        } catch (UnsupportedEncodingException e) {
            log.error("Encoding error building VNPAY hash data", e);
        }
        return hashData.toString();
    }

    /**
     * Verify VNPAY checksum returned in callback or IPN.
     */
    public static boolean verifyChecksum(Map<String, String> fields, String secretKey) {
        Map<String, String> filtered = new HashMap<>(fields);
        String vnpSecureHash = filtered.remove("vnp_SecureHash");
        filtered.remove("vnp_SecureHashType");

        if (vnpSecureHash == null || vnpSecureHash.isBlank()) {
            return false;
        }

        String signValue = buildHashData(filtered);
        String checkSum = hmacSHA512(secretKey, signValue);

        return checkSum.equalsIgnoreCase(vnpSecureHash);
    }
}

