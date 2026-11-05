package com.example.cinem.catalog.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "physical_seats")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhysicalSeat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    /** Row label, A to Z. */
    @Column(name = "seat_row", nullable = false, length = 5)
    private String seatRow;

    @Column(name = "seat_column", nullable = false)
    private int seatColumn;

    /** Row plus 2-digit column, for example A01. */
    @Column(name = "seat_code", nullable = false, length = 10)
    private String seatCode;

    /** STANDARD, VIP, SWEETBOX or BLOCKED. */
    @Column(name = "seat_type", nullable = false, length = 20)
    private String seatType;

    /** False exactly when the seat type is BLOCKED. */
    @Column(name = "is_active", nullable = false)
    private boolean active;
}
