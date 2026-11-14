package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.FnbOrder;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FnbOrderRepository extends JpaRepository<FnbOrder, Long>, JpaSpecificationExecutor<FnbOrder> {
    Optional<FnbOrder> findByPosReceiptCode(String posReceiptCode);
    Optional<FnbOrder> findByBookingOrderId(Long bookingOrderId);

    /** Row lock so two stations cannot both hand over the same order (UC16). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM FnbOrder o WHERE o.posReceiptCode = :posReceiptCode")
    Optional<FnbOrder> findByPosReceiptCodeForUpdate(@Param("posReceiptCode") String posReceiptCode);

    List<FnbOrder> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<FnbOrder> findByUserIdAndFulfillmentStatusOrderByCreatedAtDesc(Long userId, String fulfillmentStatus);

    Optional<FnbOrder> findByPosReceiptCodeAndGuestEmailIgnoreCase(String posReceiptCode, String guestEmail);
    List<FnbOrder> findByGuestEmailIgnoreCaseOrderByCreatedAtDesc(String guestEmail);
}
