package com.example.cinem.bot.service.impl;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;
import com.example.cinem.bot.dto.BotChatTurn;
import com.example.cinem.bot.service.BotHistoryService;
import com.example.cinem.bot.service.BotService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class BotServiceImpl implements BotService {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final BotHistoryService historyService;

    public BotServiceImpl(
            ObjectMapper objectMapper,
            BotHistoryService historyService,
            @Value("${cinem.rag.base-url:http://localhost:8001}") String ragBaseUrl,
            @Value("${cinem.rag.timeout-ms:30000}") int timeoutMs) {
        this.objectMapper = objectMapper;
        this.historyService = historyService;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(3000);
        requestFactory.setReadTimeout(timeoutMs);

        this.restClient = RestClient.builder()
                .baseUrl(ragBaseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    @Override
    public BotChatResponse ask(BotChatRequest request, Long userId) {
        int topK = request.topK() != null ? request.topK() : 4;
        // Accounts use their stored conversation; a client-sent history is
        // only trusted for guests, who have nothing stored.
        List<BotChatTurn> history = userId != null ? historyService.recentTurns(userId) : request.history();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("question", request.question().trim());
        payload.put("top_k", topK);
        if (history != null && !history.isEmpty()) {
            payload.put("history", history.stream()
                    .map(turn -> Map.of("role", turn.role(), "content", turn.content().trim()))
                    .toList());
        }

        try {
            String requestJson = objectMapper.writeValueAsString(payload);
            String rawResponse = restClient.post()
                    .uri("/ask")
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(requestJson)
                    .retrieve()
                    .body(String.class);

            if (rawResponse == null || rawResponse.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "CinemBot không nhận được phản hồi từ dịch vụ RAG."
                );
            }

            BotChatResponse response = objectMapper.readValue(rawResponse, BotChatResponse.class);

            BotChatResponse answer = new BotChatResponse(
                    response.question(),
                    response.answer(),
                    response.sources() != null ? response.sources() : Collections.emptyList()
            );
            if (userId != null) {
                // Only answered exchanges are stored; failures stay retryable in the widget.
                historyService.saveExchange(userId, request.question().trim(), answer);
            }
            return answer;
        } catch (ResourceAccessException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Dịch vụ CinemBot RAG chưa sẵn sàng. Hãy khởi động 'python -m RAG serve'.",
                    ex
            );
        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode().is4xxClientError()) {
                // 4xx carries a user-facing validation message from the RAG service.
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ragErrorMessage(ex), ex);
            }
            // 5xx details (hosts, configuration) stay in the RAG service log.
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "CinemBot tạm thời chưa sẵn sàng. Bạn vui lòng thử lại sau.",
                    ex
            );
        }
    }

    private String ragErrorMessage(RestClientResponseException ex) {
        String fallback = "Câu hỏi gửi tới CinemBot không hợp lệ.";
        String body = ex.getResponseBodyAsString();
        if (body == null || body.isBlank()) {
            return fallback;
        }
        try {
            Object error = objectMapper.readValue(body, Map.class).get("error");
            return error instanceof String message && !message.isBlank() ? message : fallback;
        } catch (RuntimeException parseError) {
            return fallback;
        }
    }
}
