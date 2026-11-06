package com.example.cinem.revenue.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record BaseMatrixUpdateRequest(@NotEmpty @Valid List<BaseMatrixDTO.Cell> cells) {}
