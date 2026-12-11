package com.example.cinem.ticketing.repository;

import com.example.cinem.ticketing.entity.BookingOrder;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface BookingOrderRepository extends JpaRepository<BookingOrder, Long> {

    Optional<BookingOrder> findByOrderCode(String orderCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT bo FROM BookingOrder bo WHERE bo.orderCode = :orderCode")
    Optional<BookingOrder> findByOrderCodeForUpdate(@Param("orderCode") String orderCode);

    @Query("SELECT bo.orderCode FROM BookingOrder bo " +
           "WHERE bo.status = 'PENDING_PAYMENT' AND bo.createdAt < :cutoff")
    List<String> findExpiredPendingOrderCodes(@Param("cutoff") Instant cutoff);

    Page<BookingOrder> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Page<BookingOrder> findByUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status, Pageable pageable);

    @Query(value = "SELECT bo FROM BookingOrder bo JOIN bo.showtime s " +
                   "WHERE bo.userId = :userId AND bo.status = 'PAID' AND s.startTime > :now " +
                   "ORDER BY bo.createdAt DESC",
           countQuery = "SELECT count(bo) FROM BookingOrder bo JOIN bo.showtime s " +
                        "WHERE bo.userId = :userId AND bo.status = 'PAID' AND s.startTime > :now")
    Page<BookingOrder> findUpcomingOrders(@Param("userId") Long userId, @Param("now") Instant now, Pageable pageable);

    @Query(value = "SELECT bo FROM BookingOrder bo JOIN bo.showtime s " +
                   "WHERE bo.userId = :userId AND bo.status = 'PAID' AND s.startTime <= :now " +
                   "ORDER BY bo.createdAt DESC",
           countQuery = "SELECT count(bo) FROM BookingOrder bo JOIN bo.showtime s " +
                        "WHERE bo.userId = :userId AND bo.status = 'PAID' AND s.startTime <= :now")
    Page<BookingOrder> findWatchedOrders(@Param("userId") Long userId, @Param("now") Instant now, Pageable pageable);
}

