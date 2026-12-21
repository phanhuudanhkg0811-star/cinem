package com.example.cinem.revenue.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Native SQL aggregates behind the revenue dashboard. Every period is the half-open interval
 * [fromInclusive, toExclusive). Revenue, tickets sold, top movies and genres are filtered on the
 * order's created_at; occupancy is filtered on the showtime's start_time.
 */
@Component
public class RevenueAnalyticsQueries {

    private static final String BUSINESS_ZONE = "'Asia/Ho_Chi_Minh'";

    /** Share of a PAID booking order's net total attributed to seats (floor); 0 when gross is 0. */
    private static final String TICKET_REVENUE = "CASE WHEN bo.seat_subtotal + bo.fnb_subtotal = 0 THEN 0"
            + " ELSE CAST(bo.seat_subtotal AS bigint) * bo.total_amount / (bo.seat_subtotal + bo.fnb_subtotal) END";

    private static final String SOLD_TICKET = "t.status IN ('ISSUED', 'CHECKED_IN')";

    private static final String PAID_ORDER_IN_RANGE = "bo.status = 'PAID'"
            + " AND bo.created_at >= :fromInclusive AND bo.created_at < :toExclusive";

    /**
     * Bundled F&B of a booking order is its net total minus its ticket share. Standalone F&B orders
     * (booking_order_id IS NULL) are added as is; attached fnb_orders rows are never added because
     * their amount is already inside booking_orders.
     */
    private static final String DAILY_REVENUE_SQL = "SELECT x.day,"
            + " CAST(COALESCE(SUM(x.ticket_revenue), 0) AS bigint),"
            + " CAST(COALESCE(SUM(x.fnb_revenue), 0) AS bigint)"
            + " FROM ("
            + "SELECT o.day, o.ticket_revenue, o.total_amount - o.ticket_revenue AS fnb_revenue"
            + " FROM (SELECT CAST(bo.created_at AT TIME ZONE " + BUSINESS_ZONE + " AS date) AS day,"
            + " bo.total_amount, " + TICKET_REVENUE + " AS ticket_revenue"
            + " FROM booking_orders bo WHERE " + PAID_ORDER_IN_RANGE + ") o"
            + " UNION ALL"
            + " SELECT CAST(fo.created_at AT TIME ZONE " + BUSINESS_ZONE + " AS date), 0, fo.total_amount"
            + " FROM fnb_orders fo WHERE fo.booking_order_id IS NULL"
            + " AND fo.fulfillment_status <> 'CANCELLED'"
            + " AND fo.created_at >= :fromInclusive AND fo.created_at < :toExclusive"
            + ") x GROUP BY x.day ORDER BY x.day";

    private static final String TICKETS_SOLD_SQL = "SELECT COUNT(*) FROM tickets t"
            + " JOIN booking_orders bo ON bo.id = t.booking_order_id"
            + " WHERE " + PAID_ORDER_IN_RANGE + " AND " + SOLD_TICKET;

    private static final String FNB_ORDER_COUNT_SQL = "SELECT COUNT(*) FROM fnb_orders fo"
            + " LEFT JOIN booking_orders bo ON bo.id = fo.booking_order_id"
            + " WHERE fo.created_at >= :fromInclusive AND fo.created_at < :toExclusive"
            + " AND fo.fulfillment_status <> 'CANCELLED'"
            + " AND (fo.booking_order_id IS NULL OR bo.status = 'PAID')";

    private static final String SHOWTIME_IN_RANGE = "s.status <> 'CANCELLED'"
            + " AND s.start_time >= :fromInclusive AND s.start_time < :toExclusive";

    private static final String OCCUPANCY_SQL = "SELECT"
            + " (SELECT COUNT(*) FROM tickets t"
            + " JOIN booking_orders bo ON bo.id = t.booking_order_id"
            + " JOIN showtimes s ON s.id = t.showtime_id"
            + " WHERE " + SHOWTIME_IN_RANGE + " AND bo.status = 'PAID' AND " + SOLD_TICKET + "),"
            + " (SELECT CAST(COALESCE(SUM(r.total_seats), 0) AS bigint) FROM showtimes s"
            + " JOIN screening_rooms r ON r.id = s.room_id"
            + " WHERE " + SHOWTIME_IN_RANGE + ")";

    private static final String TOP_MOVIES_SQL = "SELECT m.id, m.title, m.poster_url,"
            + " CAST(COALESCE(SUM(o.tickets_sold), 0) AS bigint) AS movie_tickets_sold,"
            + " CAST(COALESCE(SUM(o.ticket_revenue), 0) AS bigint) AS movie_ticket_revenue"
            + " FROM (SELECT bo.showtime_id, " + TICKET_REVENUE + " AS ticket_revenue,"
            + " (SELECT COUNT(*) FROM tickets t WHERE t.booking_order_id = bo.id AND " + SOLD_TICKET + ")"
            + " AS tickets_sold"
            + " FROM booking_orders bo WHERE " + PAID_ORDER_IN_RANGE + ") o"
            + " JOIN showtimes s ON s.id = o.showtime_id"
            + " JOIN movies m ON m.id = s.movie_id"
            + " GROUP BY m.id, m.title, m.poster_url"
            + " ORDER BY movie_ticket_revenue DESC, m.id"
            + " LIMIT :maxRows";

    private static final String GENRE_TICKETS_SQL = "SELECT g.id, g.name, COUNT(*) AS tickets_sold"
            + " FROM tickets t"
            + " JOIN booking_orders bo ON bo.id = t.booking_order_id"
            + " JOIN showtimes s ON s.id = bo.showtime_id"
            + " JOIN movie_genres mg ON mg.movie_id = s.movie_id"
            + " JOIN genres g ON g.id = mg.genre_id"
            + " WHERE " + PAID_ORDER_IN_RANGE + " AND " + SOLD_TICKET
            + " GROUP BY g.id, g.name"
            + " ORDER BY tickets_sold DESC, g.id";

    @PersistenceContext
    private EntityManager entityManager;

    public List<AnalyticsRows.DailyRevenue> dailyRevenue(Instant fromInclusive, Instant toExclusive) {
        return rows(DAILY_REVENUE_SQL, fromInclusive, toExclusive).stream()
                .map(row -> new AnalyticsRows.DailyRevenue(
                        toLocalDate(row[0]), toLong(row[1]), toLong(row[2])))
                .toList();
    }

    public long ticketsSold(Instant fromInclusive, Instant toExclusive) {
        return toLong(range(TICKETS_SOLD_SQL, fromInclusive, toExclusive).getSingleResult());
    }

    public long fnbOrderCount(Instant fromInclusive, Instant toExclusive) {
        return toLong(range(FNB_ORDER_COUNT_SQL, fromInclusive, toExclusive).getSingleResult());
    }

    public AnalyticsRows.Occupancy occupancy(Instant fromInclusive, Instant toExclusive) {
        Object[] row = (Object[]) range(OCCUPANCY_SQL, fromInclusive, toExclusive).getSingleResult();
        return new AnalyticsRows.Occupancy(toLong(row[0]), toLong(row[1]));
    }

    public List<AnalyticsRows.TopMovie> topMovies(Instant fromInclusive, Instant toExclusive, int limit) {
        Query query = range(TOP_MOVIES_SQL, fromInclusive, toExclusive).setParameter("maxRows", limit);
        return rows(query).stream()
                .map(row -> new AnalyticsRows.TopMovie(
                        toLong(row[0]), (String) row[1], (String) row[2], toLong(row[3]), toLong(row[4])))
                .toList();
    }

    public List<AnalyticsRows.GenreTickets> genreTickets(Instant fromInclusive, Instant toExclusive) {
        return rows(GENRE_TICKETS_SQL, fromInclusive, toExclusive).stream()
                .map(row -> new AnalyticsRows.GenreTickets(toLong(row[0]), (String) row[1], toLong(row[2])))
                .toList();
    }

    private Query range(String sql, Instant fromInclusive, Instant toExclusive) {
        return entityManager.createNativeQuery(sql)
                .setParameter("fromInclusive", fromInclusive)
                .setParameter("toExclusive", toExclusive);
    }

    private List<Object[]> rows(String sql, Instant fromInclusive, Instant toExclusive) {
        return rows(range(sql, fromInclusive, toExclusive));
    }

    @SuppressWarnings("unchecked")
    private static List<Object[]> rows(Query query) {
        return query.getResultList();
    }

    private static long toLong(Object value) {
        return ((Number) value).longValue();
    }

    private static LocalDate toLocalDate(Object value) {
        if (value instanceof LocalDate localDate) {
            return localDate;
        }
        if (value instanceof java.sql.Date sqlDate) {
            return sqlDate.toLocalDate();
        }
        throw new IllegalStateException("Unexpected date column type: " + value.getClass().getName());
    }
}
