package com.example.cinem.revenue.service;

import com.example.cinem.revenue.dto.PromotionCampaignDTO;
import com.example.cinem.revenue.dto.PromotionCampaignRequest;
import com.example.cinem.revenue.dto.PromotionCampaignSummaryDTO;

public interface PromotionService {

    PromotionCampaignSummaryDTO listCampaigns(String status, String search, String channel);

    PromotionCampaignDTO createCampaign(PromotionCampaignRequest request, Long managerId);

    PromotionCampaignDTO updateCampaign(Long id, PromotionCampaignRequest request, Long managerId);

    PromotionCampaignDTO deactivateCampaign(Long id, String reason, Long managerId);

    PromotionCampaignDTO activateCampaign(Long id, Long managerId);

    java.util.List<PromotionCampaignDTO> getLandingPromotions();
}
