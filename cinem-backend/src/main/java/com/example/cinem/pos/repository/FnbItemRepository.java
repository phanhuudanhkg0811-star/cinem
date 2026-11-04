package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.FnbItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FnbItemRepository extends JpaRepository<FnbItem, Long> {
    List<FnbItem> findByIsAvailableTrueOrderByUnitPriceAsc();
}

