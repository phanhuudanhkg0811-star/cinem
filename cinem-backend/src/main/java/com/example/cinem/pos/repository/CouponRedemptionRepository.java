package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.CouponRedemption;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Set;

public interface CouponRedemptionRepository extends JpaRepository<CouponRedemption, Long> {

    boolean existsByCouponIdAndUserId(Long couponId, Long userId);

    @Query("SELECT cr.couponId FROM CouponRedemption cr WHERE cr.userId = :userId")
    Set<Long> findRedeemedCouponIdsByUserId(@Param("userId") Long userId);

    void deleteByOrderCode(String orderCode);
}
