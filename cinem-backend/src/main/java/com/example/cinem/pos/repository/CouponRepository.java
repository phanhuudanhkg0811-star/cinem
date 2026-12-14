package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CouponRepository extends JpaRepository<Coupon, Long> {
    Optional<Coupon> findByCodeIgnoreCaseAndIsActiveTrue(String code);

    Optional<Coupon> findByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);

    List<Coupon> findByIsActiveTrueOrderByCreatedAtDesc();

    List<Coupon> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(Long userId);

    List<Coupon> findByUserIdIsNullOrderByCreatedAtDesc();

    /**
     * Atomically consumes 1 redemption slot while preventing over-redemption under concurrency.
     * Automatically transitions campaign status to EXHAUSTED when reaching usage_limit.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Coupon c SET " +
            "c.usedCount = COALESCE(c.usedCount, 0) + 1, " +
            "c.version = COALESCE(c.version, 0) + 1, " +
            "c.status = CASE WHEN c.usageLimit IS NOT NULL AND (COALESCE(c.usedCount, 0) + 1) >= c.usageLimit " +
            "                THEN 'EXHAUSTED' ELSE c.status END, " +
            "c.isActive = CASE WHEN (c.usageLimit IS NOT NULL AND (COALESCE(c.usedCount, 0) + 1) >= c.usageLimit) " +
            "                  OR UPPER(c.code) LIKE 'CNM-%' THEN false ELSE c.isActive END " +
            "WHERE c.id = :id " +
            "AND c.isActive = true " +
            "AND UPPER(COALESCE(c.status, 'ACTIVE')) NOT IN ('DEACTIVATED', 'EXHAUSTED') " +
            "AND (c.usageLimit IS NULL OR COALESCE(c.usedCount, 0) < c.usageLimit)")
    int incrementUsedCountAtomically(@Param("id") Long id);

    /**
     * Releases 1 reserved redemption slot if a pending payment fails or is cancelled.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Coupon c SET " +
            "c.usedCount = CASE WHEN COALESCE(c.usedCount, 0) > 0 THEN COALESCE(c.usedCount, 0) - 1 ELSE 0 END, " +
            "c.version = COALESCE(c.version, 0) + 1, " +
            "c.status = CASE WHEN UPPER(COALESCE(c.status, '')) = 'EXHAUSTED' THEN 'ACTIVE' ELSE c.status END, " +
            "c.isActive = CASE WHEN UPPER(COALESCE(c.status, '')) = 'DEACTIVATED' THEN false ELSE true END " +
            "WHERE UPPER(c.code) = UPPER(:code) " +
            "AND COALESCE(c.usedCount, 0) > 0")
    int releaseUsedCountAtomically(@Param("code") String code);
}
