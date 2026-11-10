package com.example.cinem.engagement.repository;

import com.example.cinem.engagement.entity.LoyaltyAccount;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoyaltyAccountRepository extends JpaRepository<LoyaltyAccount, Long> {
}

