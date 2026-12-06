package com.example.cinem.revenue.service.optimization;

import com.example.cinem.revenue.dto.ScheduleOptimizationItemDTO;
import com.example.cinem.revenue.dto.ScheduleProposalDTO;
import com.example.cinem.revenue.dto.TopFactorDTO;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * Optional natural-language explanation for a deterministic UC17 proposal.
 *
 * <p>The forecast service remains the source of truth for occupancy, revenue
 * and schedule items. Gemini receives a compact summary of those facts and can
 * only enrich the response's {@code explanation} field.</p>
 */
@Slf4j
@Service
public class ScheduleExplainer {

    private static final String GEMINI_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent";
    private static final int CONNECT_TIMEOUT_MS = 3_000;
    private static final int READ_TIMEOUT_MS = 8_000;
    private static final int MAX_ITEMS_IN_PROMPT = 8;

    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final String geminiApiKey;
    private final String geminiModel;

    public ScheduleExplainer(
            ObjectMapper objectMapper,
            @Value("${cinem.gemini.api-key:}") String geminiApiKey,
            @Value("${cinem.gemini.summary-model:gemini-2.5-flash}") String geminiModel) {
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey == null ? "" : geminiApiKey.trim();
        this.geminiModel = geminiModel == null || geminiModel.isBlank()
                ? "gemini-2.5-flash"
                : geminiModel.trim();

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(CONNECT_TIMEOUT_MS);
        requestFactory.setReadTimeout(READ_TIMEOUT_MS);
        this.restClient = RestClient.builder().requestFactory(requestFactory).build();
    }

    /**
     * Explains the proposal, or returns {@code null} when Gemini is not
     * configured or cannot be reached. Explanation is deliberately optional so
     * the deterministic scheduling feature remains available without an API
     * key.
     */
    public String explain(ScheduleProposalDTO proposal) {
        if (proposal == null || geminiApiKey.isBlank()) {
            return null;
        }

        try {
            String requestJson = objectMapper.writeValueAsString(Map.of(
                    "contents", List.of(Map.of(
                            "parts", List.of(Map.of("text", buildPrompt(proposal)))
                    )),
                    "generationConfig", Map.of(
                            "temperature", 0.2,
                            "maxOutputTokens", 220
                    )
            ));

            String rawResponse = restClient.post()
                    .uri(GEMINI_ENDPOINT, geminiModel)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .header("x-goog-api-key", geminiApiKey)
                    .body(requestJson)
                    .retrieve()
                    .body(String.class);

            if (rawResponse == null || rawResponse.isBlank()) {
                return null;
            }

            JsonNode root = objectMapper.readTree(rawResponse);
            String explanation = root.path("candidates").path(0)
                    .path("content").path("parts").path(0)
                    .path("text").asText("")
                    .trim();
            return explanation.isBlank() ? null : explanation;
        } catch (Exception ex) {
            // Do not log ex.getMessage(): RestClient/network messages may
            // contain the complete request URL and sensitive query parameters.
            log.warn("Gemini schedule explanation failed; proposal will be returned without explanation "
                    + "(exceptionType={})", ex.getClass().getSimpleName());
            return null;
        }
    }

    private String buildPrompt(ScheduleProposalDTO proposal) {
        StringBuilder prompt = new StringBuilder("""
                Bạn là trợ lý lập lịch cho rạp chiếu phim Cinem.
                Hãy giải thích ngắn gọn bằng tiếng Việt vì sao proposal lịch chiếu dưới đây hợp lý.
                Chỉ sử dụng các số liệu và yếu tố được cung cấp; không tự bịa dữ liệu, không thay đổi lịch,
                không đề xuất lại phim hoặc giờ chiếu. Nêu rõ nếu proposal có warning.
                Trả về tối đa 3 câu, không markdown và không đề cập đến việc bạn là mô hình ngôn ngữ.

                Dữ liệu proposal:
                """);
        prompt.append("- Tuần bắt đầu: ").append(proposal.weekStart()).append('\n');
        prompt.append("- Tổng doanh thu kỳ vọng của lịch tối ưu: ")
                .append(proposal.totalExpectedRevenue()).append('\n');
        prompt.append("- Doanh thu kỳ vọng baseline: ")
                .append(proposal.baselineExpectedRevenue()).append('\n');
        prompt.append("- Uplift: ").append(proposal.upliftPercent()).append("%\n");
        prompt.append("- Số item: ")
                .append(proposal.items() == null ? 0 : proposal.items().size()).append('\n');
        prompt.append("- Warning: ")
                .append(proposal.warnings() == null || proposal.warnings().isEmpty()
                        ? "không có"
                        : String.join(" | ", proposal.warnings()))
                .append('\n');

        List<ScheduleOptimizationItemDTO> items = proposal.items() == null
                ? List.of()
                : proposal.items().stream()
                        .filter(Objects::nonNull)
                        .filter(item -> !item.locked())
                        .sorted(Comparator.comparingLong(ScheduleOptimizationItemDTO::expectedRevenue).reversed())
                        .limit(MAX_ITEMS_IN_PROMPT)
                        .toList();
        prompt.append("- Một số suất mới có doanh thu kỳ vọng cao nhất:\n");
        if (items.isEmpty()) {
            prompt.append("  không có\n");
        } else {
            for (ScheduleOptimizationItemDTO item : items) {
                prompt.append("  + ")
                        .append(safe(item.movieTitle())).append(" tại phòng ")
                        .append(item.roomId()).append(" lúc ")
                        .append(item.date()).append(' ').append(item.startTime())
                        .append(", occupancy dự báo ").append(item.predictedOccupancy())
                        .append(", doanh thu ").append(item.expectedRevenue())
                        .append(", yếu tố: ").append(formatFactors(item.topFactors()))
                        .append('\n');
            }
        }
        return prompt.toString();
    }

    private static String formatFactors(List<TopFactorDTO> factors) {
        if (factors == null || factors.isEmpty()) {
            return "không có";
        }
        return factors.stream()
                .filter(Objects::nonNull)
                .map(factor -> factor.label() + " (" + factor.contribution() + ")")
                .collect(Collectors.joining(", "));
    }

    private static String safe(String value) {
        return value == null || value.isBlank() ? "(không rõ tên phim)" : value.trim();
    }
}
