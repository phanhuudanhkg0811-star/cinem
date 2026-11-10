package com.example.cinem.revenue.service.impl;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.revenue.entity.BasePriceEntry;
import com.example.cinem.revenue.entity.CustomerType;
import com.example.cinem.revenue.entity.PricingRule;
import com.example.cinem.revenue.repository.BasePriceEntryRepository;
import com.example.cinem.revenue.repository.PricingRuleRepository;
import com.example.cinem.revenue.service.PriceCalculator;
import com.example.cinem.revenue.service.PriceInput;
import com.example.cinem.revenue.service.PriceQuote;
import com.example.cinem.revenue.service.PricingCalculationService;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PricingCalculationServiceImpl implements PricingCalculationService {

    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final List<String> ROOM_TYPES = List.of("ROOM_2D", "ROOM_3D", "ROOM_IMAX");
    private static final List<String> SEAT_TYPES = List.of("STANDARD", "VIP", "SWEETBOX");
    private static final String STANDARD = "STANDARD";

    private final PricingRuleRepository ruleRepository;
    private final BasePriceEntryRepository matrixRepository;

    @Override
    public Map<String, PriceQuote> quoteSeatTypes(
            String roomType, int basePrice, Instant startTime, Collection<String> seatTypes, CustomerType customerType) {
        ZonedDateTime local = startTime.atZone(VN);
        return quote(
                roomType,
                basePrice,
                local.toLocalDate(),
                local.toLocalTime(),
                seatTypes,
                customerType,
                ruleRepository.findByActiveTrue(),
                loadMatrix(roomType));
    }

    @Override
    public PriceQuote estimate(
            String roomType, String seatType, LocalDate date, LocalTime time, CustomerType customerType) {
        if (!ROOM_TYPES.contains(roomType)) {
            throw new BadRequestException("Định dạng phòng không hợp lệ: " + roomType);
        }
        String seatKey = seatType == null ? "" : seatType.toUpperCase(Locale.ROOT);
        if (!SEAT_TYPES.contains(seatKey)) {
            throw new BadRequestException("Loại ghế không hợp lệ: " + seatType);
        }
        Map<String, Integer> matrix = loadMatrix(roomType);
        int basePrice = matrix.getOrDefault(STANDARD, 0);
        return quote(
                        roomType,
                        basePrice,
                        date,
                        time,
                        List.of(seatType),
                        customerType,
                        ruleRepository.findByActiveTrue(),
                        matrix)
                .get(seatKey);
    }

    private Map<String, PriceQuote> quote(
            String roomType,
            int basePrice,
            LocalDate date,
            LocalTime time,
            Collection<String> seatTypes,
            CustomerType customerType,
            List<PricingRule> rules,
            Map<String, Integer> matrix) {
        int standard = matrix.getOrDefault(STANDARD, 0);

        Map<String, PriceQuote> result = new LinkedHashMap<>();
        for (String seatType : seatTypes) {
            String key = seatType.toUpperCase(Locale.ROOT);
            int seatDelta = matrix.containsKey(key) ? matrix.get(key) - standard : 0;
            PriceInput input = new PriceInput(roomType, key, basePrice, date, time, customerType);
            result.put(key, PriceCalculator.calculate(input, seatDelta, rules));
        }
        return result;
    }

    private Map<String, Integer> loadMatrix(String roomType) {
        Map<String, Integer> matrix = new HashMap<>();
        for (BasePriceEntry e : matrixRepository.findByRoomType(roomType)) {
            matrix.put(e.getSeatType().toUpperCase(Locale.ROOT), e.getAmount());
        }
        return matrix;
    }
}
