package com.example.cinem.revenue.dto;

import java.time.Instant;

public record ModelInfoDTO(
        boolean ready,
        String version,
        Instant trainedAt,
        Double maeTest,
        Double maeBaseline
) {
}
