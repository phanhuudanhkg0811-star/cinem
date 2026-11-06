package com.example.cinem.revenue.dto;

import java.util.List;

public record RulePreviewDTO(List<PricingRuleDTO> conflicts, int suggestedPriority, List<PriceSampleDTO> samples) {}
