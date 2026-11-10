package com.example.cinem.revenue.repository;

import com.example.cinem.revenue.entity.BasePriceEntry;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BasePriceEntryRepository extends JpaRepository<BasePriceEntry, Long> {

    List<BasePriceEntry> findByRoomType(String roomType);
}
