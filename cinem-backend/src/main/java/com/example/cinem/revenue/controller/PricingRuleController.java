package com.example.cinem.revenue.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import com.example.cinem.revenue.dto.BaseMatrixDTO;
import com.example.cinem.revenue.dto.BaseMatrixUpdateRequest;
import com.example.cinem.revenue.dto.PriceEstimateRequest;
import com.example.cinem.revenue.dto.PricingRuleDTO;
import com.example.cinem.revenue.dto.PricingRuleRequest;
import com.example.cinem.revenue.dto.RulePreviewDTO;
import com.example.cinem.revenue.dto.RuleStatusRequest;
import com.example.cinem.revenue.service.PriceQuote;
import com.example.cinem.revenue.service.PricingCalculationService;
import com.example.cinem.revenue.service.PricingRuleService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/pricing")
@RequiredArgsConstructor
public class PricingRuleController {

    private final PricingRuleService ruleService;
    private final PricingCalculationService calculationService;

    @GetMapping("/rules")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<List<PricingRuleDTO>>> list() {
        return ResponseEntity.ok(ApiResponse.ok(ruleService.list()));
    }

    @PostMapping("/rules")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PricingRuleDTO>> create(
            @Valid @RequestBody PricingRuleRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thêm quy tắc giá thành công.", ruleService.create(request, principal.getId())));
    }

    @PutMapping("/rules/{id}")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PricingRuleDTO>> update(
            @PathVariable Long id,
            @Valid @RequestBody PricingRuleRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật quy tắc giá thành công.",
                ruleService.update(id, request, principal.getId())));
    }

    @PatchMapping("/rules/{id}/status")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PricingRuleDTO>> setStatus(
            @PathVariable Long id,
            @Valid @RequestBody RuleStatusRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái quy tắc giá thành công.",
                ruleService.setActive(id, request.active(), principal.getId())));
    }

    @PostMapping("/rules/preview")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<RulePreviewDTO>> preview(
            @Valid @RequestBody PricingRuleRequest request,
            @RequestParam(required = false) Long excludeId) {
        return ResponseEntity.ok(ApiResponse.ok(ruleService.preview(request, excludeId)));
    }

    @GetMapping("/base-matrix")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<BaseMatrixDTO>> matrix() {
        return ResponseEntity.ok(ApiResponse.ok(ruleService.matrix()));
    }

    @PutMapping("/base-matrix")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<BaseMatrixDTO>> updateMatrix(
            @Valid @RequestBody BaseMatrixUpdateRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật bảng giá cơ bản thành công.",
                ruleService.updateMatrix(request, principal.getId())));
    }

    @PostMapping("/estimate")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PriceQuote>> estimate(@Valid @RequestBody PriceEstimateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(calculationService.estimate(
                request.roomType(), request.seatType(), request.date(), request.time(), request.customerType())));
    }
}
