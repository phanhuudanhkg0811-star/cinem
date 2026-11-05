package com.example.cinem.catalog.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "screening_rooms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScreeningRoom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    /** ROOM_2D, ROOM_3D or ROOM_IMAX. */
    @Column(name = "room_type", nullable = false, length = 20)
    private String roomType;

    @Column(name = "total_seats", nullable = false)
    private int totalSeats;

    @Column(nullable = false, length = 20)
    private String status;

    /** Display format derived from the room type: 2D, 3D or IMAX. Not persisted. */
    public String format() {
        return switch (roomType) {
            case "ROOM_3D" -> "3D";
            case "ROOM_IMAX" -> "IMAX";
            default -> "2D";
        };
    }
}
