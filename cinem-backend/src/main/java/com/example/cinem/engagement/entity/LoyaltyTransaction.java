package com.example.cinem.engagement.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(name = "loyalty_transactions")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoyaltyTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "txn_id")
    private Long txnId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "booking_order_id")
    private Long bookingOrderId;

    @Column(name = "point_delta", nullable = false)
    private Integer pointDelta;

    @Column(nullable = false, length = 255)
    private String reason;

    @CreatedDate
    @Column(name = "transaction_time", nullable = false, updatable = false)
    private Instant transactionTime;
}

