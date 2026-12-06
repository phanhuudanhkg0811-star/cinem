package com.example.cinem.revenue.service;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.dto.ScheduleItemDTO;
import com.example.cinem.revenue.dto.HeatmapDTO;
import com.example.cinem.revenue.dto.ModelInfoDTO;
import com.example.cinem.revenue.dto.ScheduleProposalDTO;

import java.time.LocalDate;
import java.util.List;

/**
 * Application service for UC17 AI-assisted showtime optimization.
 */
public interface AIShowtimeOptimizerService {

    ScheduleProposalDTO propose(LocalDate weekStart);

    HeatmapDTO heatmap(int days);

    ModelInfoDTO modelInfo();

    List<ScheduleItemDTO> apply(List<CreateShowtimeRequest> items);
}
