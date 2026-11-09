package com.example.cinem.revenue.dto;

import java.time.LocalDate;
import java.util.List;

public record DashboardDTO(
        Range range,
        Kpis kpis,
        List<DailyRevenue> revenueByDay,
        List<TopMovie> topMovies,
        List<GenreShare> genreShare) {

    public record Range(LocalDate from, LocalDate to) {}

    /** {@code occupancyRate} is within [0,1], rounded to 4 decimals. */
    public record Kpis(
            long totalRevenue,
            long ticketRevenue,
            long fnbRevenue,
            long ticketsSold,
            long fnbOrders,
            double occupancyRate) {}

    public record DailyRevenue(LocalDate date, long ticketRevenue, long fnbRevenue) {}

    public record TopMovie(long movieId, String title, String posterUrl, long ticketsSold, long ticketRevenue) {}

    public record GenreShare(long genreId, String name, long ticketsSold, double share) {}
}
