package com.example.cinem.revenue.dto;

import java.util.List;

public record BaseMatrixDTO(List<Cell> cells) {

    public record Cell(String roomType, String seatType, int amount) {}
}
