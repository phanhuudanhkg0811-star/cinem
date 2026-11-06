package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.FnbOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FnbOrderRepository extends JpaRepository<FnbOrder, Long> {
    Optional<FnbOrder> findByPosReceiptCode(String posReceiptCode);
    Optional<FnbOrder> findByBookingOrderId(Long bookingOrderId);

    List<FnbOrder> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<FnbOrder> findByUserIdAndFulfillmentStatusOrderByCreatedAtDesc(Long userId, String fulfillmentStatus);

    Optional<FnbOrder> findByPosReceiptCodeAndGuestEmailIgnoreCase(String posReceiptCode, String guestEmail);
    List<FnbOrder> findByGuestEmailIgnoreCaseOrderByCreatedAtDesc(String guestEmail);
}
