package com.example.cinem.revenue.controller;

import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.revenue.dto.PriceEstimateRequest;
import com.example.cinem.revenue.dto.PublicPriceQuoteDTO;
import com.example.cinem.revenue.service.PricingCalculationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public, read-only price quote endpoint for customer-facing features such as CinemBot. */
@RestController
@RequestMapping("/v1/public/pricing")
@RequiredArgsConstructor
public class PublicPricingController {

    private final PricingCalculationService calculationService;

    @PostMapping("/quote")
    public ResponseEntity<ApiResponse<PublicPriceQuoteDTO>> quote(
            @Valid @RequestBody PriceEstimateRequest request) {
        var quote = calculationService.estimate(
                request.roomType(), request.seatType(), request.date(), request.time(), request.customerType());
        return ResponseEntity.ok(ApiResponse.ok(PublicPriceQuoteDTO.from(quote)));
    }
}
