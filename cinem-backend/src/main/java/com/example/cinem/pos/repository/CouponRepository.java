package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CouponRepository extends JpaRepository<Coupon, Long> {
    Optional<Coupon> findByCodeIgnoreCaseAndIsActiveTrue(String code);

    List<Coupon> findByIsActiveTrueOrderByCreatedAtDesc();

    List<Coupon> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(Long userId);
}
