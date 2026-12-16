package com.example.cinem.pos.entity;

import com.example.cinem.identity.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "fnb_orders")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FnbOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pos_receipt_code", nullable = false, unique = true, length = 32)
    private String posReceiptCode;

    @Column(name = "booking_order_id")
    private Long bookingOrderId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "staff_id")
    private User staff;

    @Column(name = "guest_name", length = 100)
    private String guestName;

    @Column(name = "guest_phone", length = 20)
    private String guestPhone;

    @Column(name = "guest_email", length = 255)
    private String guestEmail;

    @Column(name = "discount_amount", nullable = false)
    @Builder.Default
    private Integer discountAmount = 0;

    @Column(name = "coupon_code", length = 50)
    private String couponCode;

    @Column(name = "total_amount", nullable = false)
    private Integer totalAmount;

    @Column(name = "payment_method", nullable = false, length = 30)
    private String paymentMethod; // MOMO, CASH, CARD, INTEGRATED_ONLINE

    @Column(name = "fulfillment_status", nullable = false, length = 20)
    @Builder.Default
    private String fulfillmentStatus = "PENDING"; // PENDING, FULFILLED, CANCELLED

    /** Set when staff hand the order over; null while PENDING. */
    @Column(name = "fulfilled_at")
    private Instant fulfilledAt;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @OneToMany(mappedBy = "fnbOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<FnbOrderLine> orderLines = new ArrayList<>();
}

