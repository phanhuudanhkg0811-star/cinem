package com.example.cinem.revenue.service;

import com.example.cinem.revenue.dto.DashboardDTO;
import java.time.LocalDate;

public interface RevenueAnalyticsService {

    /**
     * Builds the admin revenue dashboard for the inclusive Vietnam-local date range. A null {@code to}
     * means today (Vietnam); a null {@code from} means {@code to - 6 days}.
     */
    DashboardDTO getDashboard(LocalDate from, LocalDate to);
}
