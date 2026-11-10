package com.example.cinem.ticketing.entity;

import com.example.cinem.catalog.entity.PhysicalSeat;
import com.example.cinem.catalog.entity.Showtime;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.domain.Persistable;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "tickets", uniqueConstraints = {
        @UniqueConstraint(name = "uk_showtime_physical_seat", columnNames = { "showtime_id", "seat_id" })
})
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket implements Persistable<UUID> {

    @Id
    @Column(name = "ticket_uuid", updatable = false, nullable = false)
    private UUID ticketUuid;

    @Transient
    @Builder.Default
    private boolean isNewRecord = true;

    @Override
    public UUID getId() {
        return ticketUuid;
    }

    @Override
    public boolean isNew() {
        return isNewRecord || createdAt == null;
    }

    @PostLoad
    @PostPersist
    void markNotNew() {
        this.isNewRecord = false;
    }

    @Column(name = "ticket_code", nullable = false, unique = true, length = 32)
    private String ticketCode;

    @Column(name = "booking_order_id", nullable = false)
    private Long bookingOrderId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "showtime_id", nullable = false)
    private Showtime showtime;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seat_id", nullable = false)
    private PhysicalSeat seat;

    @Column(name = "seat_code", nullable = false, length = 10)
    private String seatCode;

    @Column(name = "unit_price", nullable = false)
    private Integer unitPrice;

    @Column(name = "price_breakdown", columnDefinition = "TEXT")
    private String priceBreakdown;

    @Column(name = "qr_payload", nullable = false, columnDefinition = "TEXT")
    private String qrPayload;

    @Column(name = "hmac_signature", nullable = false, length = 255)
    private String hmacSignature;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "ISSUED";

    @Column(name = "checked_in_at")
    private Instant checkedInAt;

    @Column(name = "checked_in_by")
    private Long checkedInBy;

    @Column(name = "gate_id", length = 50)
    private String gateId;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
