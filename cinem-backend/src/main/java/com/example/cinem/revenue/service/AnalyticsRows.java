package com.example.cinem.revenue.service;

import java.time.LocalDate;

/** Raw aggregate rows returned by {@link RevenueAnalyticsQueries}. Amounts are in VND (đồng). */
public final class AnalyticsRows {

    private AnalyticsRows() {
    }

    /** Revenue of one Vietnam-local calendar day; only days with data are returned. */
    public record DailyRevenue(LocalDate day, long ticketRevenue, long fnbRevenue) {
    }

    /** Seats sold versus seats offered by the showtimes of a period. */
    public record Occupancy(long seatsSold, long capacity) {
    }

    public record TopMovie(long movieId, String title, String posterUrl, long ticketsSold, long ticketRevenue) {
    }

    public record GenreTickets(long genreId, String name, long ticketsSold) {
    }
}
