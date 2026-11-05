package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.FnbOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FnbOrderRepository extends JpaRepository<FnbOrder, Long> {
    Optional<FnbOrder> findByPosReceiptCode(String posReceiptCode);
    Optional<FnbOrder> findByBookingOrderId(Long bookingOrderId);
}
