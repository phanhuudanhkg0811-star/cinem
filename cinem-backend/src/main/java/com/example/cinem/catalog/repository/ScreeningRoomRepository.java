package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.entity.ScreeningRoom;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ScreeningRoomRepository extends JpaRepository<ScreeningRoom, Long> {
    Optional<ScreeningRoom> findByName(String name);
}
