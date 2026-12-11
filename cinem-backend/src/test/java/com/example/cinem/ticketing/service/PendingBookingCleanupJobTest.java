package com.example.cinem.ticketing.service;

import com.example.cinem.ticketing.repository.BookingOrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PendingBookingCleanupJobTest {

    @Mock
    private BookingOrderRepository bookingOrderRepository;

    @Mock
    private BookingService bookingService;

    private PendingBookingCleanupJob job;

    @BeforeEach
    void setUp() {
        job = new PendingBookingCleanupJob(bookingOrderRepository, bookingService);
        ReflectionTestUtils.setField(job, "pendingExpirationMinutes", 16L);
    }

    @Test
    @DisplayName("Plan 04: does nothing when no pending orders are expired")
    void expireAbandonedPendingBookings_empty_doesNothing() {
        when(bookingOrderRepository.findExpiredPendingOrderCodes(any(Instant.class))).thenReturn(List.of());

        int count = job.expireAbandonedPendingBookings();

        assertThat(count).isZero();
        verifyNoInteractions(bookingService);
    }

    @Test
    @DisplayName("Plan 04: expires all abandoned orders and isolates per-order errors")
    void expireAbandonedPendingBookings_isolatesErrorsAndExpiresRest() {
        when(bookingOrderRepository.findExpiredPendingOrderCodes(any(Instant.class)))
                .thenReturn(List.of("CNM-EXP-1", "CNM-EXP-2", "CNM-EXP-3"));

        doNothing()
                .when(bookingService).markPaymentFailed(eq("CNM-EXP-1"), anyString(), isNull(), eq("SYSTEM_TIMEOUT"), anyString());
        doThrow(new RuntimeException("Transient DB lock timeout"))
                .when(bookingService).markPaymentFailed(eq("CNM-EXP-2"), anyString(), isNull(), eq("SYSTEM_TIMEOUT"), anyString());
        doNothing()
                .when(bookingService).markPaymentFailed(eq("CNM-EXP-3"), anyString(), isNull(), eq("SYSTEM_TIMEOUT"), anyString());

        int count = job.expireAbandonedPendingBookings();

        assertThat(count).isEqualTo(2);
        verify(bookingService).markPaymentFailed(eq("CNM-EXP-1"), anyString(), isNull(), eq("SYSTEM_TIMEOUT"), anyString());
        verify(bookingService).markPaymentFailed(eq("CNM-EXP-2"), anyString(), isNull(), eq("SYSTEM_TIMEOUT"), anyString());
        verify(bookingService).markPaymentFailed(eq("CNM-EXP-3"), anyString(), isNull(), eq("SYSTEM_TIMEOUT"), anyString());
    }
}
