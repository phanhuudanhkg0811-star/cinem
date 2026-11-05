package com.example.cinem.catalog.repository;

import com.example.cinem.catalog.entity.PhysicalSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface PhysicalSeatRepository extends JpaRepository<PhysicalSeat, Long> {

    List<PhysicalSeat> findByRoomIdOrderBySeatRowAscSeatColumnAsc(Long roomId);

    List<PhysicalSeat> findByRoomIdAndIsActiveTrueOrderBySeatRowAscSeatColumnAsc(Long roomId);

    /** Rows of {roomId, max row label, max column} for every room that has seats. */
    @Query("select s.room.id, max(s.seatRow), max(s.seatColumn) from PhysicalSeat s group by s.room.id")
    List<Object[]> findGridSizes();

    /** Codes of the given seats that hold a live ticket for a showtime that has not finished yet. */
    @Query(value = """
            select s.seat_code from physical_seats s
            where s.id in (:seatIds)
              and exists (
                  select 1 from tickets t
                  join showtimes st on st.id = t.showtime_id
                  where t.seat_id = s.id
                    and t.status in ('ISSUED', 'CHECKED_IN')
                    and st.status in ('SCHEDULED', 'OPEN_BOOKING')
                    and st.end_time > :now)
            order by s.seat_code
            """, nativeQuery = true)
    List<String> findSeatCodesWithUpcomingTickets(@Param("seatIds") List<Long> seatIds,
                                                  @Param("now") Instant now);
}
