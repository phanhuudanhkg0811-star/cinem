package com.example.cinem.revenue.service;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.dto.ScheduleItemDTO;
import tools.jackson.databind.JsonNode;

import java.time.LocalDate;
import java.util.List;

/**
 * Application service for UC17 AI-assisted showtime optimization.
 *
 * <p>Typed public UC17 records are introduced at the controller boundary in
 * T3.11. Until then, the three forecast responses are represented as Jackson
 * trees so their JSON object shape is preserved.</p>
 */
public interface AIShowtimeOptimizerService {

    JsonNode propose(LocalDate weekStart);

    JsonNode heatmap(int days);

    JsonNode modelInfo();

    List<ScheduleItemDTO> apply(List<CreateShowtimeRequest> items);
}
