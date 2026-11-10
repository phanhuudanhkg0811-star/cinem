package com.example.cinem.engagement.repository;

import com.example.cinem.engagement.entity.LoyaltyTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LoyaltyTransactionRepository extends JpaRepository<LoyaltyTransaction, Long> {
    List<LoyaltyTransaction> findTop20ByUserIdOrderByTransactionTimeDesc(Long userId);
    Page<LoyaltyTransaction> findByUserIdOrderByTransactionTimeDesc(Long userId, Pageable pageable);
}

