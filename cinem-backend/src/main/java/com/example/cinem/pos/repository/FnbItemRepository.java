package com.example.cinem.pos.repository;

import com.example.cinem.pos.entity.FnbItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FnbItemRepository extends JpaRepository<FnbItem, Long> {
    List<FnbItem> findByIsAvailableTrueOrderByUnitPriceAsc();

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE FnbItem f SET f.stockQuantity = f.stockQuantity + :quantity, f.version = COALESCE(f.version, 0) + 1 WHERE f.id = :id")
    int restoreStockAtomically(@Param("id") Long id, @Param("quantity") int quantity);
}
