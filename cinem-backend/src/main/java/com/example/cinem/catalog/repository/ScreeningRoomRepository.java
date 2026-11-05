package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.entity.ScreeningRoom;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ScreeningRoomRepository extends JpaRepository<ScreeningRoom, Long> {

    Optional<ScreeningRoom> findByName(String name);

    List<ScreeningRoom> findAllByOrderByNameAsc();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    /** Row lock that serializes scheduling and status changes for one room. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from ScreeningRoom r where r.id = :id")
    Optional<ScreeningRoom> findByIdForUpdate(@Param("id") Long id);
}
