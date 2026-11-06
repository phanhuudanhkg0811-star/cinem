package com.example.cinem.revenue.dto;

import jakarta.validation.constraints.NotNull;

public record RuleStatusRequest(@NotNull Boolean active) {}
