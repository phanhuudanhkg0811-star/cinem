package com.example.cinem.ticketing.service;

import com.example.cinem.ticketing.repository.BookingOrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Periodically expires abandoned PENDING_PAYMENT booking orders so their reserved seats,
 * coupon quotas, and F&B stock are released automatically.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class PendingBookingCleanupJob {

    private final BookingOrderRepository bookingOrderRepository;
    private final BookingService bookingService;

    // 16 minutes = 15-minute VNPAY expiration window + 1-minute grace buffer for late IPN
    @Value("${cinem.booking.pending-expiration-minutes:16}")
    private long pendingExpirationMinutes;

    @Scheduled(fixedDelayString = "${cinem.booking.cleanup-interval-ms:60000}")
    public int expireAbandonedPendingBookings() {
        Instant cutoff = Instant.now().minus(pendingExpirationMinutes, ChronoUnit.MINUTES);
        List<String> expiredOrderCodes = bookingOrderRepository.findExpiredPendingOrderCodes(cutoff);
        if (expiredOrderCodes == null || expiredOrderCodes.isEmpty()) {
            return 0;
        }

        int expiredCount = 0;
        String reason = "Đơn hàng đã hết hạn thanh toán sau " + pendingExpirationMinutes + " phút.";
        for (String orderCode : expiredOrderCodes) {
            try {
                bookingService.markPaymentFailed(
                        orderCode,
                        reason,
                        null,
                        "SYSTEM_TIMEOUT",
                        "{\"reason\":\"EXPIRED_PENDING_PAYMENT\"}"
                );
                expiredCount++;
            } catch (Exception ex) {
                log.warn("Failed to expire pending booking {}: {}", orderCode, ex.getMessage());
            }
        }

        if (expiredCount > 0) {
            log.info("Expired {} abandoned PENDING_PAYMENT booking order(s) older than {} minutes.",
                    expiredCount, pendingExpirationMinutes);
        }
        return expiredCount;
    }
}
