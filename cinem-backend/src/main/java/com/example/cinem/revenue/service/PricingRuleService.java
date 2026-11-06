package com.example.cinem.revenue.service;

import com.example.cinem.revenue.dto.BaseMatrixDTO;
import com.example.cinem.revenue.dto.BaseMatrixUpdateRequest;
import com.example.cinem.revenue.dto.PricingRuleDTO;
import com.example.cinem.revenue.dto.PricingRuleRequest;
import com.example.cinem.revenue.dto.RulePreviewDTO;
import java.util.List;

public interface PricingRuleService {

    List<PricingRuleDTO> list();

    PricingRuleDTO create(PricingRuleRequest request, Long userId);

    PricingRuleDTO update(Long id, PricingRuleRequest request, Long userId);

    PricingRuleDTO setActive(Long id, boolean active, Long userId);

    RulePreviewDTO preview(PricingRuleRequest request, Long excludeId);

    BaseMatrixDTO matrix();

    BaseMatrixDTO updateMatrix(BaseMatrixUpdateRequest request, Long userId);
}
