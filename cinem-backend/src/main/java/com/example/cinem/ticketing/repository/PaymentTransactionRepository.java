package com.example.cinem.ticketing.repository;

import com.example.cinem.ticketing.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {

    Optional<PaymentTransaction> findByGatewayTxnRef(String gatewayTxnRef);

    List<PaymentTransaction> findByBookingOrderId(Long bookingOrderId);

    boolean existsByGatewayTxnRefAndStatus(String gatewayTxnRef, String status);
}
