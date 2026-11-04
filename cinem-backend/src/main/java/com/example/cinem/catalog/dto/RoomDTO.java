package com.example.cinem.catalog.dto;

public record RoomDTO(
        Long id,
        String name,
        String roomType,
        String format,
        int totalSeats,
        String status,
        int rowCount,
        int columnCount
) {
}
