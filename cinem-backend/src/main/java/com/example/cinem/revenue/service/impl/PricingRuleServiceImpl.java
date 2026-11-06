package com.example.cinem.revenue.service.impl;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.revenue.dto.BaseMatrixDTO;
import com.example.cinem.revenue.dto.BaseMatrixUpdateRequest;
import com.example.cinem.revenue.dto.PriceSampleDTO;
import com.example.cinem.revenue.dto.PricingRuleDTO;
import com.example.cinem.revenue.dto.PricingRuleRequest;
import com.example.cinem.revenue.dto.RulePreviewDTO;
import com.example.cinem.revenue.entity.AdjustmentType;
import com.example.cinem.revenue.entity.BasePriceEntry;
import com.example.cinem.revenue.entity.CustomerType;
import com.example.cinem.revenue.entity.PricingRule;
import com.example.cinem.revenue.entity.PricingRuleType;
import com.example.cinem.revenue.repository.BasePriceEntryRepository;
import com.example.cinem.revenue.repository.PricingRuleRepository;
import com.example.cinem.revenue.service.PriceCalculator;
import com.example.cinem.revenue.service.PriceInput;
import com.example.cinem.revenue.service.PricingAuditWriter;
import com.example.cinem.revenue.service.PricingRuleService;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class PricingRuleServiceImpl implements PricingRuleService {

    private static final List<String> ROOM_TYPES = List.of("ROOM_2D", "ROOM_3D", "ROOM_IMAX");
    private static final List<String> SEAT_TYPES = List.of("STANDARD", "VIP", "SWEETBOX");
    private static final String STANDARD = "STANDARD";
    private static final LocalTime DEFAULT_TIME = LocalTime.of(10, 0);
    private static final String RULES = "pricing_rules";
    private static final String MATRIX = "pricing_base_matrix";

    private final PricingRuleRepository ruleRepository;
    private final BasePriceEntryRepository matrixRepository;
    private final PricingAuditWriter audit;

    // ---------- rules ----------

    @Override
    @Transactional(readOnly = true)
    public List<PricingRuleDTO> list() {
        return ruleRepository.findAll().stream()
                .sorted(Comparator.comparingInt(PricingRule::getPriority)
                        .reversed()
                        .thenComparing(PricingRule::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(PricingRuleServiceImpl::toDto)
                .toList();
    }

    @Override
    public PricingRuleDTO create(PricingRuleRequest request, Long userId) {
        PricingRule rule = build(request);
        rule.setActive(true);
        guard(rule, null);
        rule.setCreatedBy(userId);
        rule.setUpdatedBy(userId);
        rule.setCreatedAt(Instant.now());
        rule.setUpdatedAt(Instant.now());
        PricingRule saved = ruleRepository.save(rule);
        audit.record(userId, "PRICING_RULE_CREATED", RULES, String.valueOf(saved.getId()), "Created " + describe(saved));
        return toDto(saved);
    }

    @Override
    public PricingRuleDTO update(Long id, PricingRuleRequest request, Long userId) {
        PricingRule existing = find(id);
        PricingRule candidate = build(request);
        candidate.setId(id);
        candidate.setActive(existing.isActive());
        guard(candidate, id);

        existing.setRuleName(candidate.getRuleName());
        existing.setRuleType(candidate.getRuleType());
        existing.setAdjustmentType(candidate.getAdjustmentType());
        existing.setAdjustmentValue(candidate.getAdjustmentValue());
        existing.setStartTime(candidate.getStartTime());
        existing.setEndTime(candidate.getEndTime());
        existing.setDaysOfWeek(candidate.getDaysOfWeek());
        existing.setHolidayDates(candidate.getHolidayDates());
        existing.setCustomerType(candidate.getCustomerType());
        existing.setRoomTypes(candidate.getRoomTypes());
        existing.setSeatTypes(candidate.getSeatTypes());
        existing.setEffectiveFrom(candidate.getEffectiveFrom());
        existing.setEffectiveTo(candidate.getEffectiveTo());
        existing.setPriority(candidate.getPriority());
        existing.setUpdatedBy(userId);
        existing.setUpdatedAt(Instant.now());
        PricingRule saved = ruleRepository.save(existing);
        audit.record(userId, "PRICING_RULE_UPDATED", RULES, String.valueOf(saved.getId()), "Updated " + describe(saved));
        return toDto(saved);
    }

    @Override
    public PricingRuleDTO setActive(Long id, boolean active, Long userId) {
        PricingRule rule = find(id);
        if (active) {
            List<PricingRule> blocking = conflictsOf(rule, id).stream()
                    .filter(c -> c.getPriority() >= rule.getPriority())
                    .toList();
            throwIfBlocking(blocking);
        }
        rule.setActive(active);
        rule.setUpdatedBy(userId);
        rule.setUpdatedAt(Instant.now());
        PricingRule saved = ruleRepository.save(rule);
        audit.record(
                userId,
                active ? "PRICING_RULE_ACTIVATED" : "PRICING_RULE_DEACTIVATED",
                RULES,
                String.valueOf(saved.getId()),
                (active ? "Activated " : "Deactivated ") + describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public RulePreviewDTO preview(PricingRuleRequest request, Long excludeId) {
        PricingRule candidate = build(request);
        candidate.setId(excludeId);
        candidate.setActive(true);
        List<PricingRule> conflicts = conflictsOf(candidate, excludeId);
        int suggested = conflicts.stream()
                .mapToInt(PricingRule::getPriority)
                .max()
                .orElse(candidate.getPriority() - 1)
                + 1;
        List<PriceSampleDTO> samples = samples(candidate, excludeId).stream()
                .map(Sample::dto)
                .toList();
        return new RulePreviewDTO(conflicts.stream().map(PricingRuleServiceImpl::toDto).toList(), suggested, samples);
    }

    // ---------- matrix ----------

    @Override
    @Transactional(readOnly = true)
    public BaseMatrixDTO matrix() {
        return toMatrixDto(matrixRepository.findAll());
    }

    @Override
    public BaseMatrixDTO updateMatrix(BaseMatrixUpdateRequest request, Long userId) {
        for (BaseMatrixDTO.Cell cell : request.cells()) {
            if (cell.amount() <= 0 || cell.amount() % 1000 != 0) {
                throw new BadRequestException("Giá phải lớn hơn 0 và là bội số của 1.000đ");
            }
        }
        List<BasePriceEntry> entries = matrixRepository.findAll();
        List<BasePriceEntry> changed = new ArrayList<>();
        Instant now = Instant.now();
        for (BaseMatrixDTO.Cell cell : request.cells()) {
            BasePriceEntry entry = entries.stream()
                    .filter(e -> e.getRoomType().equals(cell.roomType()) && e.getSeatType().equals(cell.seatType()))
                    .findFirst()
                    .orElseThrow(() -> new BadRequestException(
                            "Không có ô giá " + cell.roomType() + "/" + cell.seatType()));
            entry.setAmount(cell.amount());
            entry.setUpdatedBy(userId);
            entry.setUpdatedAt(now);
            changed.add(entry);
        }
        matrixRepository.saveAll(changed);
        audit.record(
                userId,
                "PRICING_BASE_MATRIX_UPDATED",
                MATRIX,
                "ALL",
                "Updated base prices: "
                        + changed.stream()
                                .map(e -> e.getRoomType() + "/" + e.getSeatType() + "=" + e.getAmount())
                                .collect(Collectors.joining(", ")));
        return toMatrixDto(entries);
    }

    // ---------- validation ----------

    private PricingRule build(PricingRuleRequest r) {
        if (r.adjustmentType() == AdjustmentType.PERCENT && r.adjustmentValue() > 100) {
            throw new BadRequestException("Phần trăm phải từ 0 đến 100");
        }
        if (r.effectiveTo() != null && r.effectiveTo().isBefore(r.effectiveFrom())) {
            throw new BadRequestException("Ngày kết thúc hiệu lực phải sau hoặc bằng ngày bắt đầu");
        }
        Set<String> roomTypes = checkTypes(r.roomTypes(), ROOM_TYPES, "định dạng phòng");
        Set<String> seatTypes = checkTypes(r.seatTypes(), SEAT_TYPES, "loại ghế");

        PricingRule rule = PricingRule.builder()
                .ruleName(r.ruleName().trim())
                .ruleType(r.ruleType())
                .adjustmentType(r.adjustmentType())
                .adjustmentValue(r.adjustmentValue())
                .roomTypes(roomTypes)
                .seatTypes(seatTypes)
                .effectiveFrom(r.effectiveFrom())
                .effectiveTo(r.effectiveTo())
                .priority(r.priority())
                .build();

        switch (r.ruleType()) {
            case TIME_SLOT -> {
                if (r.startTime() == null || r.endTime() == null) {
                    throw new BadRequestException("Khung giờ cần có giờ bắt đầu và giờ kết thúc");
                }
                if (!r.startTime().isBefore(r.endTime())) {
                    throw new BadRequestException("Giờ bắt đầu phải trước giờ kết thúc");
                }
                rule.setStartTime(r.startTime());
                rule.setEndTime(r.endTime());
            }
            case DAY_OF_WEEK -> {
                if (r.daysOfWeek() == null || r.daysOfWeek().isEmpty()) {
                    throw new BadRequestException("Cần chọn ít nhất một ngày trong tuần");
                }
                if (r.daysOfWeek().stream().anyMatch(d -> d == null || d < 1 || d > 7)) {
                    throw new BadRequestException("Ngày trong tuần phải từ 1 đến 7");
                }
                rule.setDaysOfWeek(r.daysOfWeek().stream().map(String::valueOf).collect(Collectors.toSet()));
            }
            case HOLIDAY -> {
                if (r.holidayDates() == null || r.holidayDates().isEmpty()) {
                    throw new BadRequestException("Cần chọn ít nhất một ngày lễ");
                }
                rule.setHolidayDates(
                        r.holidayDates().stream().map(LocalDate::toString).collect(Collectors.toSet()));
            }
            case CUSTOMER_TYPE -> {
                if (r.customerType() == null) {
                    throw new BadRequestException("Cần chọn loại khách hàng");
                }
                rule.setCustomerType(r.customerType());
            }
        }
        return rule;
    }

    private static Set<String> checkTypes(Set<String> values, List<String> allowed, String label) {
        if (values == null) {
            return new HashSet<>();
        }
        for (String v : values) {
            if (!allowed.contains(v)) {
                throw new BadRequestException("Giá trị " + label + " không hợp lệ: " + v);
            }
        }
        return new HashSet<>(values);
    }

    /** Conflict and negative price checks; never trusts the preview step. */
    private void guard(PricingRule candidate, Long excludeId) {
        if (candidate.isActive()) {
            throwIfBlocking(conflictsOf(candidate, excludeId).stream()
                    .filter(c -> c.getPriority() >= candidate.getPriority())
                    .toList());
        }
        for (Sample s : samples(candidate, excludeId)) {
            if (s.applies() && s.rawAfter() < 0) {
                throw new BadRequestException("Giá vé sau điều chỉnh bị âm với ghế " + s.seatType()
                        + " định dạng " + s.roomType() + ". Hãy giảm mức ưu đãi cho ghế " + s.seatType()
                        + " định dạng " + s.roomType());
            }
        }
    }

    private static void throwIfBlocking(List<PricingRule> blocking) {
        if (!blocking.isEmpty()) {
            throw new ConflictException("Quy tắc bị xung đột với: "
                    + blocking.stream().map(PricingRule::getRuleName).collect(Collectors.joining(", "))
                    + ". Hãy tăng độ ưu tiên hoặc điều chỉnh điều kiện.");
        }
    }

    // ---------- conflicts ----------

    private List<PricingRule> conflictsOf(PricingRule candidate, Long excludeId) {
        return ruleRepository.findByActiveTrue().stream()
                .filter(o -> !Objects.equals(o.getId(), excludeId))
                .filter(o -> o.getRuleType() == candidate.getRuleType())
                .filter(o -> periodsOverlap(candidate, o))
                .filter(o -> overlapOrEmpty(candidate.getRoomTypes(), o.getRoomTypes()))
                .filter(o -> overlapOrEmpty(candidate.getSeatTypes(), o.getSeatTypes()))
                .filter(o -> conditionOverlap(candidate, o))
                .toList();
    }

    private static boolean periodsOverlap(PricingRule a, PricingRule b) {
        boolean aStartsBeforeBEnds = b.getEffectiveTo() == null || !a.getEffectiveFrom().isAfter(b.getEffectiveTo());
        boolean bStartsBeforeAEnds = a.getEffectiveTo() == null || !b.getEffectiveFrom().isAfter(a.getEffectiveTo());
        return aStartsBeforeBEnds && bStartsBeforeAEnds;
    }

    private static boolean overlapOrEmpty(Set<String> a, Set<String> b) {
        if (a == null || a.isEmpty() || b == null || b.isEmpty()) {
            return true;
        }
        return a.stream().anyMatch(b::contains);
    }

    private static boolean intersects(Set<String> a, Set<String> b) {
        return a != null && b != null && a.stream().anyMatch(b::contains);
    }

    private static boolean conditionOverlap(PricingRule a, PricingRule b) {
        return switch (a.getRuleType()) {
            case TIME_SLOT -> a.getStartTime() != null
                    && a.getEndTime() != null
                    && b.getStartTime() != null
                    && b.getEndTime() != null
                    && a.getStartTime().isBefore(b.getEndTime())
                    && b.getStartTime().isBefore(a.getEndTime());
            case DAY_OF_WEEK -> intersects(a.getDaysOfWeek(), b.getDaysOfWeek());
            case HOLIDAY -> intersects(a.getHolidayDates(), b.getHolidayDates());
            case CUSTOMER_TYPE -> a.getCustomerType() != null && a.getCustomerType() == b.getCustomerType();
        };
    }

    // ---------- preview samples ----------

    private record Sample(String roomType, String seatType, boolean applies, int before, int after, int rawAfter) {
        PriceSampleDTO dto() {
            return new PriceSampleDTO(roomType, seatType, before, after);
        }
    }

    private List<Sample> samples(PricingRule candidate, Long excludeId) {
        Map<String, Map<String, Integer>> table = matrixByRoom();
        List<PricingRule> others = ruleRepository.findByActiveTrue().stream()
                .filter(o -> !Objects.equals(o.getId(), excludeId))
                .toList();
        List<PricingRule> withCandidate = new ArrayList<>(others);
        withCandidate.add(candidate);

        LocalDate date = sampleDate(candidate);
        LocalTime time = candidate.getRuleType() == PricingRuleType.TIME_SLOT ? candidate.getStartTime() : DEFAULT_TIME;
        CustomerType customer =
                candidate.getRuleType() == PricingRuleType.CUSTOMER_TYPE ? candidate.getCustomerType() : null;

        List<Sample> result = new ArrayList<>();
        for (String room : ROOM_TYPES) {
            Map<String, Integer> prices = table.getOrDefault(room, Map.of());
            int base = prices.getOrDefault(STANDARD, 0);
            for (String seat : SEAT_TYPES) {
                int delta = prices.getOrDefault(seat, base) - base;
                PriceInput input = new PriceInput(room, seat, base, date, time, customer);
                int before = PriceCalculator.calculate(input, delta, others).finalPrice();
                var after = PriceCalculator.calculate(input, delta, withCandidate);
                boolean applies = containsOrAll(candidate.getRoomTypes(), room)
                        && containsOrAll(candidate.getSeatTypes(), seat);
                result.add(new Sample(room, seat, applies, before, after.finalPrice(), after.rawPrice()));
            }
        }
        return result;
    }

    private static boolean containsOrAll(Set<String> set, String value) {
        return set == null || set.isEmpty() || set.contains(value);
    }

    private static LocalDate sampleDate(PricingRule rule) {
        LocalDate from = rule.getEffectiveFrom();
        return switch (rule.getRuleType()) {
            case DAY_OF_WEEK -> rule.getDaysOfWeek().stream()
                    .map(d -> from.plusDays(Math.floorMod(Integer.parseInt(d) - from.getDayOfWeek().getValue(), 7)))
                    .min(Comparator.naturalOrder())
                    .orElse(from);
            case HOLIDAY -> rule.getHolidayDates().stream()
                    .map(LocalDate::parse)
                    .min(Comparator.naturalOrder())
                    .orElse(from);
            default -> from;
        };
    }

    private Map<String, Map<String, Integer>> matrixByRoom() {
        return matrixRepository.findAll().stream()
                .collect(Collectors.groupingBy(
                        BasePriceEntry::getRoomType,
                        Collectors.toMap(BasePriceEntry::getSeatType, BasePriceEntry::getAmount, (a, b) -> b)));
    }

    // ---------- mapping ----------

    private PricingRule find(Long id) {
        return ruleRepository
                .findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy quy tắc giá #" + id));
    }

    private static String describe(PricingRule r) {
        return "rule '" + r.getRuleName() + "' (" + r.getRuleType() + ", priority " + r.getPriority() + ")";
    }

    private static BaseMatrixDTO toMatrixDto(Collection<BasePriceEntry> entries) {
        return new BaseMatrixDTO(entries.stream()
                .map(e -> new BaseMatrixDTO.Cell(e.getRoomType(), e.getSeatType(), e.getAmount()))
                .toList());
    }

    private static PricingRuleDTO toDto(PricingRule r) {
        return new PricingRuleDTO(
                r.getId(),
                r.getRuleName(),
                r.getRuleType(),
                r.getAdjustmentType(),
                r.getAdjustmentValue(),
                r.getStartTime(),
                r.getEndTime(),
                orEmpty(r.getDaysOfWeek()).stream()
                        .map(Integer::valueOf)
                        .collect(Collectors.toCollection(TreeSet::new)),
                orEmpty(r.getHolidayDates()).stream()
                        .map(LocalDate::parse)
                        .collect(Collectors.toCollection(TreeSet::new)),
                r.getCustomerType(),
                new TreeSet<>(orEmpty(r.getRoomTypes())),
                new TreeSet<>(orEmpty(r.getSeatTypes())),
                r.getEffectiveFrom(),
                r.getEffectiveTo(),
                r.getPriority(),
                r.isActive(),
                r.getCreatedBy(),
                r.getUpdatedBy(),
                r.getCreatedAt(),
                r.getUpdatedAt());
    }

    private static Set<String> orEmpty(Set<String> s) {
        return s == null ? Set.of() : s;
    }
}
