package com.example.cinem.revenue.service;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public record PriceQuote(int finalPrice, int rawPrice, List<PriceLine> lines) {

    public String snapshot() {
        return Stream.concat(lines.stream().map(PriceQuote::token), Stream.of("FINAL=" + finalPrice))
                .collect(Collectors.joining("|"));
    }

    private static String token(PriceLine line) {
        String name = line.ruleId() != null ? "RULE#" + line.ruleId() : line.kind();
        return name + "=" + line.amount();
    }
}
