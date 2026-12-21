package com.example.cinem.revenue.dto;

import java.util.List;

public record HeatmapDTO(
        List<HeatmapCellDTO> cells
) {
}
