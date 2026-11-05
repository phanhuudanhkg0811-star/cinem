package com.example.cinem.catalog.dto;

import java.util.List;

public record RoomMatrixDTO(
        Long id,
        String name,
        String roomType,
        String format,
        String status,
        int rowCount,
        int columnCount,
        List<SeatDTO> seats
) {
}
