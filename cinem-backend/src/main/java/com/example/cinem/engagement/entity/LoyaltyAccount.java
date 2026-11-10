package com.example.cinem.engagement.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.domain.Persistable;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(name = "loyalty_accounts")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoyaltyAccount implements Persistable<Long> {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "current_points", nullable = false)
    @Builder.Default
    private Integer currentPoints = 0;

    @Column(name = "membership_tier", nullable = false, length = 20)
    @Builder.Default
    private String membershipTier = "SILVER"; // SILVER, GOLD, PLATINUM

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Transient
    @Builder.Default
    private boolean isNewRecord = true;

    @Override
    public Long getId() {
        return userId;
    }

    @Override
    public boolean isNew() {
        return isNewRecord || updatedAt == null;
    }

    @PostLoad
    @PostPersist
    void markNotNew() {
        this.isNewRecord = false;
    }
}
