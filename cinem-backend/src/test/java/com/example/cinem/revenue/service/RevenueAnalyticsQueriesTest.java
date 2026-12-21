package com.example.cinem.revenue.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.sql.Date;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RevenueAnalyticsQueriesTest {

    private static final Instant FROM = Instant.parse("2026-12-01T17:00:00Z");
    private static final Instant TO = Instant.parse("2026-12-15T17:00:00Z");

    @Mock
    private EntityManager entityManager;

    @Mock
    private Query query;

    private RevenueAnalyticsQueries analyticsQueries;

    @BeforeEach
    void setUp() {
        analyticsQueries = new RevenueAnalyticsQueries();
        ReflectionTestUtils.setField(analyticsQueries, "entityManager", entityManager);
        when(entityManager.createNativeQuery(anyString())).thenReturn(query);
        when(query.setParameter(anyString(), any())).thenReturn(query);
    }

    @Test
    @DisplayName("P5: fnbOrderCount excludes CANCELLED orders and unpaid booking-bundled F&B orders")
    void fnbOrderCount_filtersCancelledAndUnpaidBundledOrders() {
        when(query.getSingleResult()).thenReturn(42L);

        long count = analyticsQueries.fnbOrderCount(FROM, TO);

        assertThat(count).isEqualTo(42L);
        ArgumentCaptor<String> sqlCaptor = ArgumentCaptor.forClass(String.class);
        verify(entityManager).createNativeQuery(sqlCaptor.capture());
        String sql = sqlCaptor.getValue();
        assertThat(sql)
                .contains("LEFT JOIN booking_orders bo ON bo.id = fo.booking_order_id")
                .contains("fo.fulfillment_status <> 'CANCELLED'")
                .contains("(fo.booking_order_id IS NULL OR bo.status = 'PAID')");
    }

    @Test
    @DisplayName("P5: dailyRevenue excludes CANCELLED standalone F&B orders and maps date rows")
    void dailyRevenue_excludesCancelledStandaloneFnbAndMapsRows() {
        when(query.getResultList()).thenReturn(List.<Object[]>of(
                new Object[]{Date.valueOf(LocalDate.of(2026, 12, 10)), 1_200_000L, 150_000L},
                new Object[]{LocalDate.of(2026, 12, 11), 800_000L, 90_000L}
        ));

        List<AnalyticsRows.DailyRevenue> result = analyticsQueries.dailyRevenue(FROM, TO);

        assertThat(result).containsExactly(
                new AnalyticsRows.DailyRevenue(LocalDate.of(2026, 12, 10), 1_200_000L, 150_000L),
                new AnalyticsRows.DailyRevenue(LocalDate.of(2026, 12, 11), 800_000L, 90_000L)
        );
        ArgumentCaptor<String> sqlCaptor = ArgumentCaptor.forClass(String.class);
        verify(entityManager).createNativeQuery(sqlCaptor.capture());
        assertThat(sqlCaptor.getValue())
                .contains("fo.booking_order_id IS NULL")
                .contains("fo.fulfillment_status <> 'CANCELLED'");
    }
}
