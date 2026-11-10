package com.example.cinem.ticketing.dto;

public record SeatDTO(
    Long id,
    String seatRow,
    int seatColumn,
    String seatCode,
    String seatType,
    int price,
    String status
) {}
