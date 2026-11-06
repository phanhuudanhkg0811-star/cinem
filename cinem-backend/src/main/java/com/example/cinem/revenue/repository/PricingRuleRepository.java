package com.example.cinem.revenue.repository;

import com.example.cinem.revenue.entity.PricingRule;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PricingRuleRepository extends JpaRepository<PricingRule, Long> {

    List<PricingRule> findByActiveTrue();
}
