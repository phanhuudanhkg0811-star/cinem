package com.example.cinem.revenue.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;
import com.example.cinem.revenue.dto.DeactivatePromotionRequest;
import com.example.cinem.revenue.dto.PromotionCampaignDTO;
import com.example.cinem.revenue.dto.PromotionCampaignRequest;
import com.example.cinem.revenue.dto.PromotionCampaignSummaryDTO;
import com.example.cinem.revenue.service.PromotionService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PromotionControllerTest {

    @Mock
    private PromotionService promotionService;

    @Test
    void listAndCreateAndDeactivateDelegateToService() {
        PromotionController controller = new PromotionController(promotionService);
        UserPrincipal admin = UserPrincipal.builder()
                .id(1L)
                .email("admin@cinem.vn")
                .fullName("Admin")
                .role(Role.ROLE_ADMIN)
                .status(UserStatus.ACTIVE)
                .build();

        PromotionCampaignDTO dto = new PromotionCampaignDTO(
                1L, "Summer", "SUM20", "Desc", "PERCENTAGE", 20, 0, 50000,
                Instant.now(), Instant.now().plusSeconds(3600), 100, 0, 100,
                "ALL", "ACTIVE", true, "https://example.com/banner.jpg", true, 1,
                null, null, null, Instant.now(), Instant.now());

        PromotionCampaignSummaryDTO summary = new PromotionCampaignSummaryDTO(1, 1, 0, 0, 0, 0, 0, List.of(dto));
        when(promotionService.listCampaigns("ACTIVE", null, null)).thenReturn(summary);

        ResponseEntity<ApiResponse<PromotionCampaignSummaryDTO>> listRes =
                controller.listCampaigns("ACTIVE", null, null);
        assertThat(listRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(listRes.getBody().data().campaigns()).hasSize(1);

        PromotionCampaignRequest req = new PromotionCampaignRequest(
                "Summer", "SUM20", "Desc", "PERCENTAGE", 20, 0, 50000,
                Instant.now(), Instant.now().plusSeconds(3600), 100, "ALL",
                "https://example.com/banner.jpg", true, 1);
        when(promotionService.createCampaign(req, 1L)).thenReturn(dto);

        ResponseEntity<ApiResponse<PromotionCampaignDTO>> createRes = controller.createCampaign(req, admin);
        assertThat(createRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(createRes.getBody().data().code()).isEqualTo("SUM20");

        when(promotionService.deactivateCampaign(1L, "Done", 1L)).thenReturn(dto);
        ResponseEntity<ApiResponse<PromotionCampaignDTO>> deactRes =
                controller.deactivateCampaign(1L, new DeactivatePromotionRequest("Done"), admin);
        assertThat(deactRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        verify(promotionService).deactivateCampaign(1L, "Done", 1L);
    }
}
