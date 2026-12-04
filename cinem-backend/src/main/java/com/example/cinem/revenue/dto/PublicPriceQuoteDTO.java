package com.example.cinem.revenue.dto;

import com.example.cinem.revenue.service.PriceQuote;
import java.util.List;

public record PublicPriceQuoteDTO(
        int finalPrice,
        int rawPrice,
        List<PublicPriceLineDTO> lines
) {
    public static PublicPriceQuoteDTO from(PriceQuote quote) {
        return new PublicPriceQuoteDTO(
                quote.finalPrice(),
                quote.rawPrice(),
                quote.lines().stream()
                        .map(line -> new PublicPriceLineDTO(line.kind(), line.label(), line.amount()))
                        .toList()
        );
    }
}
