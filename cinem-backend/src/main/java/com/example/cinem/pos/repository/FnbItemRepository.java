package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.FnbItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FnbItemRepository extends JpaRepository<FnbItem, Long> {
    List<FnbItem> findByIsAvailableTrueOrderByUnitPriceAsc();
}
