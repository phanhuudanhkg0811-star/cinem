package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.FnbOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FnbOrderRepository extends JpaRepository<FnbOrder, Long> {
    Optional<FnbOrder> findByPosReceiptCode(String posReceiptCode);
}

