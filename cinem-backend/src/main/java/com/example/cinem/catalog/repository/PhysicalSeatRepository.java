package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.entity.PhysicalSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PhysicalSeatRepository extends JpaRepository<PhysicalSeat, Long> {
    List<PhysicalSeat> findByRoomIdOrderBySeatRowAscSeatColumnAsc(Long roomId);
    List<PhysicalSeat> findByRoomIdAndIsActiveTrueOrderBySeatRowAscSeatColumnAsc(Long roomId);
}
