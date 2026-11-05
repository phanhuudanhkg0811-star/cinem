package com.example.cinem.ticketing.repository;

import com.example.cinem.ticketing.entity.BookingOrder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BookingOrderRepository extends JpaRepository<BookingOrder, Long> {

    Optional<BookingOrder> findByOrderCode(String orderCode);

    Page<BookingOrder> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Page<BookingOrder> findByUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status, Pageable pageable);
}
