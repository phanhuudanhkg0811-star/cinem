package com.example.cinem.revenue.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.revenue.dto.BaseMatrixDTO;
import com.example.cinem.revenue.dto.BaseMatrixUpdateRequest;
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
import com.example.cinem.revenue.service.impl.PricingRuleServiceImpl;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class PricingRuleServiceTest {

    private static final LocalDate FROM = LocalDate.of(2026, 11, 6); // a Friday

    private PricingRuleRepository ruleRepository;
    private BasePriceEntryRepository matrixRepository;
    private PricingAuditWriter audit;
    private PricingRuleServiceImpl service;
    private List<PricingRule> active;
    private List<BasePriceEntry> matrix;

    @BeforeEach
    void setUp() {
        ruleRepository = mock(PricingRuleRepository.class);
        matrixRepository = mock(BasePriceEntryRepository.class);
        audit = mock(PricingAuditWriter.class);
        active = new ArrayList<>();
        matrix = new ArrayList<>();
        long id = 1;
        int[][] prices = {{90000, 110000, 130000}, {110000, 130000, 150000}, {130000, 150000, 170000}};
        String[] rooms = {"ROOM_2D", "ROOM_3D", "ROOM_IMAX"};
        String[] seats = {"STANDARD", "VIP", "SWEETBOX"};
        for (int r = 0; r < 3; r++) {
            for (int s = 0; s < 3; s++) {
                matrix.add(BasePriceEntry.builder()
                        .id(id++)
                        .roomType(rooms[r])
                        .seatType(seats[s])
                        .amount(prices[r][s])
                        .build());
            }
        }
        when(ruleRepository.findByActiveTrue()).thenAnswer(i -> new ArrayList<>(active));
        when(ruleRepository.findAll()).thenAnswer(i -> new ArrayList<>(active));
        when(ruleRepository.save(any(PricingRule.class))).thenAnswer(i -> {
            PricingRule r = i.getArgument(0);
            if (r.getId() == null) {
                r.setId(99L);
            }
            return r;
        });
        when(matrixRepository.findAll()).thenAnswer(i -> matrix);
        when(matrixRepository.saveAll(anyList())).thenAnswer(i -> i.getArgument(0));
        service = new PricingRuleServiceImpl(ruleRepository, matrixRepository, audit);
    }

    private static PricingRuleRequest timeSlot(
            String name, int start, int end, Set<String> seats, int priority, LocalDate from, LocalDate to) {
        return new PricingRuleRequest(
                name,
                PricingRuleType.TIME_SLOT,
                AdjustmentType.FIXED,
                10000,
                LocalTime.of(start, 0),
                LocalTime.of(end, 0),
                null,
                null,
                null,
                null,
                seats,
                from,
                to,
                priority);
    }

    private static PricingRuleRequest basic(PricingRuleType type, AdjustmentType adj, int value) {
        return new PricingRuleRequest("r", type, adj, value, null, null, null, null, null, null, null, FROM, null, 1);
    }

    private static PricingRuleRequest saturday() {
        return new PricingRuleRequest(
                "Thu Bay",
                PricingRuleType.DAY_OF_WEEK,
                AdjustmentType.FIXED,
                15000,
                null,
                null,
                Set.of(6),
                null,
                null,
                null,
                null,
                FROM,
                null,
                1);
    }

    private static PricingRule existing(
            long id, String name, int startHour, int endHour, Set<String> seats, int priority, boolean on) {
        return PricingRule.builder()
                .id(id)
                .ruleName(name)
                .ruleType(PricingRuleType.TIME_SLOT)
                .adjustmentType(AdjustmentType.FIXED)
                .adjustmentValue(10000)
                .startTime(LocalTime.of(startHour, 0))
                .endTime(LocalTime.of(endHour, 0))
                .seatTypes(seats)
                .roomTypes(Set.of())
                .effectiveFrom(FROM)
                .priority(priority)
                .active(on)
                .build();
    }

    // ---------- validation ----------

    @Test
    void create_percentOver100_rejected() {
        assertThatThrownBy(() -> service.create(basic(PricingRuleType.CUSTOMER_TYPE, AdjustmentType.PERCENT, 101), 1L))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Phần trăm phải từ 0 đến 100");
    }

    @Test
    void create_effectiveToBeforeFrom_rejected() {
        assertThatThrownBy(() -> service.create(timeSlot("a", 8, 10, null, 1, FROM, FROM.minusDays(1)), 1L))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void create_timeSlotStartNotBeforeEnd_rejected() {
        assertThatThrownBy(() -> service.create(timeSlot("a", 10, 10, null, 1, FROM, null), 1L))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.create(timeSlot("a", 12, 10, null, 1, FROM, null), 1L))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void create_emptyCondition_rejected() {
        for (PricingRuleType type :
                List.of(PricingRuleType.DAY_OF_WEEK, PricingRuleType.HOLIDAY, PricingRuleType.CUSTOMER_TYPE)) {
            assertThatThrownBy(() -> service.create(basic(type, AdjustmentType.FIXED, 1000), 1L))
                    .as(type.name())
                    .isInstanceOf(BadRequestException.class);
        }
        verify(ruleRepository, never()).save(any());
    }

    @Test
    void create_dayOutOfRange_rejected() {
        PricingRuleRequest r = new PricingRuleRequest(
                "d",
                PricingRuleType.DAY_OF_WEEK,
                AdjustmentType.FIXED,
                1000,
                null,
                null,
                Set.of(8),
                null,
                null,
                null,
                null,
                FROM,
                null,
                1);
        assertThatThrownBy(() -> service.create(r, 1L)).isInstanceOf(BadRequestException.class);
    }

    @Test
    void create_invalidRoomOrSeatType_rejected() {
        assertThatThrownBy(() -> service.create(timeSlot("a", 8, 10, Set.of("BLOCKED"), 1, FROM, null), 1L))
                .isInstanceOf(BadRequestException.class);
        PricingRuleRequest badRoom = new PricingRuleRequest(
                "a",
                PricingRuleType.TIME_SLOT,
                AdjustmentType.FIXED,
                1000,
                LocalTime.of(8, 0),
                LocalTime.of(10, 0),
                null,
                null,
                null,
                Set.of("ROOM_9D"),
                null,
                FROM,
                null,
                1);
        assertThatThrownBy(() -> service.create(badRoom, 1L)).isInstanceOf(BadRequestException.class);
    }

    // ---------- conflicts ----------

    @Test
    void create_overlapSamePriority_conflict() {
        active.add(existing(10, "Gio vang", 18, 22, Set.of(), 5, true));
        assertThatThrownBy(() -> service.create(timeSlot("moi", 20, 23, null, 5, FROM, null), 1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("Gio vang");
        verify(ruleRepository, never()).save(any());
    }

    @Test
    void create_overlapHigherPriority_saved() {
        active.add(existing(10, "Gio vang", 18, 22, Set.of(), 5, true));
        PricingRuleDTO dto = service.create(timeSlot("moi", 20, 23, null, 6, FROM, null), 7L);
        assertThat(dto.id()).isEqualTo(99L);
        assertThat(dto.createdBy()).isEqualTo(7L);
        assertThat(dto.active()).isTrue();
    }

    @Test
    void create_disjointSeatTypes_noConflict() {
        active.add(existing(10, "VIP toi", 18, 22, Set.of("VIP"), 5, true));
        PricingRuleDTO dto = service.create(timeSlot("thuong", 18, 22, Set.of("STANDARD"), 5, FROM, null), 1L);
        assertThat(dto.id()).isNotNull();
    }

    @Test
    void create_disjointPeriods_noConflict() {
        PricingRule old = existing(10, "Cu", 18, 22, Set.of(), 5, true);
        old.setEffectiveTo(FROM.plusDays(10));
        active.add(old);
        PricingRuleDTO dto = service.create(timeSlot("moi", 18, 22, null, 5, FROM.plusDays(11), null), 1L);
        assertThat(dto.id()).isNotNull();
    }

    @Test
    void create_negativePrice_rejected() {
        PricingRuleRequest r = new PricingRuleRequest(
                "SV",
                PricingRuleType.CUSTOMER_TYPE,
                AdjustmentType.FIXED,
                200000,
                null,
                null,
                null,
                null,
                CustomerType.STUDENT,
                null,
                null,
                FROM,
                null,
                1);
        assertThatThrownBy(() -> service.create(r, 1L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Hãy giảm mức ưu đãi")
                .hasMessageContaining("STANDARD")
                .hasMessageContaining("ROOM_2D");
        verify(ruleRepository, never()).save(any());
    }

    @Test
    void update_ignoresItselfInConflictCheck() {
        PricingRule self = existing(10, "Gio vang", 18, 22, Set.of(), 5, true);
        active.add(self);
        when(ruleRepository.findById(10L)).thenReturn(Optional.of(self));
        PricingRuleDTO dto = service.update(10L, timeSlot("Gio vang 2", 19, 22, null, 5, FROM, null), 3L);
        assertThat(dto.ruleName()).isEqualTo("Gio vang 2");
        assertThat(dto.updatedBy()).isEqualTo(3L);
    }

    @Test
    void setActive_false_keepsRow() {
        PricingRule r = existing(10, "Gio vang", 18, 22, Set.of(), 5, true);
        when(ruleRepository.findById(10L)).thenReturn(Optional.of(r));
        PricingRuleDTO dto = service.setActive(10L, false, 1L);
        assertThat(dto.active()).isFalse();
        verify(ruleRepository).save(r);
        verify(ruleRepository, never()).delete(any());
        verify(ruleRepository, never()).deleteById(any());
    }

    @Test
    void setActive_true_rechecksConflict() {
        PricingRule off = existing(10, "Tat", 18, 22, Set.of(), 5, false);
        active.add(existing(11, "Dang bat", 19, 21, Set.of(), 5, true));
        when(ruleRepository.findById(10L)).thenReturn(Optional.of(off));
        assertThatThrownBy(() -> service.setActive(10L, true, 1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("Dang bat");
        assertThat(off.isActive()).isFalse();
    }

    // ---------- preview ----------

    @Test
    void preview_returnsNineSamplesAndConflicts() {
        active.add(existing(10, "A", 18, 22, Set.of(), 5, true));
        active.add(existing(11, "B", 19, 21, Set.of(), 8, true));
        RulePreviewDTO p = service.preview(timeSlot("moi", 20, 23, null, 1, FROM, null), null);
        assertThat(p.samples()).hasSize(9);
        assertThat(p.conflicts()).hasSize(2);
        assertThat(p.suggestedPriority()).isEqualTo(9);
    }

    @Test
    void preview_sampleTimeSatisfiesCondition() {
        RulePreviewDTO p = service.preview(saturday(), null);
        assertThat(p.samples()).hasSize(9).allSatisfy(s -> assertThat(s.priceAfter() - s.priceBefore())
                .isEqualTo(15000));
    }

    // ---------- matrix ----------

    @Test
    void updateMatrix_notMultipleOfThousand_rejected() {
        var req = new BaseMatrixUpdateRequest(List.of(new BaseMatrixDTO.Cell("ROOM_2D", "STANDARD", 95500)));
        assertThatThrownBy(() -> service.updateMatrix(req, 1L)).isInstanceOf(BadRequestException.class);
        verify(matrixRepository, never()).saveAll(anyList());
    }

    @Test
    void updateMatrix_zeroOrNegative_rejected() {
        for (int amount : new int[] {0, -1000}) {
            var req = new BaseMatrixUpdateRequest(List.of(new BaseMatrixDTO.Cell("ROOM_2D", "STANDARD", amount)));
            assertThatThrownBy(() -> service.updateMatrix(req, 1L)).isInstanceOf(BadRequestException.class);
        }
    }

    @Test
    void updateMatrix_setsUpdatedBy() {
        var req = new BaseMatrixUpdateRequest(List.of(new BaseMatrixDTO.Cell("ROOM_2D", "STANDARD", 95000)));
        BaseMatrixDTO dto = service.updateMatrix(req, 4L);
        BasePriceEntry changed = matrix.get(0);
        assertThat(changed.getAmount()).isEqualTo(95000);
        assertThat(changed.getUpdatedBy()).isEqualTo(4L);
        assertThat(changed.getUpdatedAt()).isNotNull();
        assertThat(dto.cells()).hasSize(9);
    }

    @Test
    void updateMatrix_unknownCell_rejected() {
        var req = new BaseMatrixUpdateRequest(List.of(new BaseMatrixDTO.Cell("ROOM_9D", "STANDARD", 95000)));
        assertThatThrownBy(() -> service.updateMatrix(req, 1L)).isInstanceOf(BadRequestException.class);
    }

    // ---------- audit ----------

    @Test
    void create_writesAuditLog() {
        service.create(timeSlot("moi", 8, 10, null, 1, FROM, null), 7L);
        verify(audit).record(eq(7L), eq("PRICING_RULE_CREATED"), eq("pricing_rules"), eq("99"), anyString());
    }

    @Test
    void setActive_writesAuditLog() {
        PricingRule r = existing(10, "Gio vang", 18, 22, Set.of(), 5, true);
        when(ruleRepository.findById(10L)).thenReturn(Optional.of(r));
        service.setActive(10L, false, 2L);
        verify(audit).record(eq(2L), eq("PRICING_RULE_DEACTIVATED"), eq("pricing_rules"), eq("10"), anyString());
        service.setActive(10L, true, 2L);
        verify(audit).record(eq(2L), eq("PRICING_RULE_ACTIVATED"), eq("pricing_rules"), eq("10"), anyString());
    }

    @Test
    void updateMatrix_writesAuditLog() {
        var req = new BaseMatrixUpdateRequest(List.of(new BaseMatrixDTO.Cell("ROOM_2D", "STANDARD", 95000)));
        service.updateMatrix(req, 4L);
        verify(audit).record(eq(4L), eq("PRICING_BASE_MATRIX_UPDATED"), eq("pricing_base_matrix"), any(), anyString());
    }

    @Test
    void rejectedChange_writesNoAudit() {
        active.add(existing(10, "Gio vang", 18, 22, Set.of(), 5, true));
        assertThatThrownBy(() -> service.create(timeSlot("moi", 20, 23, null, 5, FROM, null), 1L))
                .isInstanceOf(ConflictException.class);
        verify(audit, never()).record(any(), anyString(), anyString(), any(), anyString());
    }
}
