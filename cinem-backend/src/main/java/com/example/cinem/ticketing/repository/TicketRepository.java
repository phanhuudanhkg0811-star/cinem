package com.example.cinem.ticketing.repository;

import com.example.cinem.ticketing.entity.Ticket;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface TicketRepository extends JpaRepository<Ticket, UUID> {

    @Query("SELECT t.seat.id FROM Ticket t WHERE t.showtime.id = :showtimeId AND t.status IN ('ISSUED', 'CHECKED_IN')")
    Set<Long> findBookedSeatIdsByShowtimeId(@Param("showtimeId") Long showtimeId);

    /**
     * Checks if a user has at least one ticket with status CHECKED_IN for a given movie.
     * Essential for UC09 Verified Reviews gating.
     */
    @Query(value = """
        SELECT COUNT(*) > 0
        FROM tickets t
        JOIN booking_orders bo ON t.booking_order_id = bo.id
        JOIN showtimes s ON t.showtime_id = s.id
        WHERE bo.user_id = :userId
          AND s.movie_id = :movieId
          AND t.status = 'CHECKED_IN'
    """, nativeQuery = true)
    boolean hasCheckedInTicketForMovie(@Param("userId") Long userId, @Param("movieId") Long movieId);

    Optional<Ticket> findByTicketUuid(UUID ticketUuid);

    Optional<Ticket> findByTicketCode(String ticketCode);

    List<Ticket> findByBookingOrderId(Long bookingOrderId);

    List<Ticket> findByBookingOrderIdIn(Collection<Long> bookingOrderIds);

    /** Row lock so two gates scanning the same ticket cannot both admit it (UC15). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Ticket t WHERE t.ticketUuid = :ticketUuid")
    Optional<Ticket> findByTicketUuidForUpdate(@Param("ticketUuid") UUID ticketUuid);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Ticket t WHERE t.ticketCode = :ticketCode")
    Optional<Ticket> findByTicketCodeForUpdate(@Param("ticketCode") String ticketCode);
}
