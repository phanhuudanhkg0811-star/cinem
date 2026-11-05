package com.example.cinem.catalog.service;

import com.example.cinem.catalog.dto.CreateShowtimeRequest;
import com.example.cinem.catalog.dto.ScheduleItemDTO;

import java.time.LocalDate;
import java.util.List;

public interface ShowtimeSchedulingService {

    /** All rooms, showtimes starting on that day (Asia/Ho_Chi_Minh), including cancelled ones. */
    List<ScheduleItemDTO> schedule(LocalDate date);

    ScheduleItemDTO create(CreateShowtimeRequest request);

    ScheduleItemDTO cancel(Long id);
}
