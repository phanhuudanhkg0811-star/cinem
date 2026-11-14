package com.example.cinem.bot.service.impl;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;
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

import java.util.Collections;
import java.util.Map;

@Service
public class BotServiceImpl implements BotService {

    private final RestClient restClient;

    public BotServiceImpl(
            RestClient.Builder restClientBuilder,
            @Value("${cinem.rag.base-url:http://localhost:8001}") String ragBaseUrl,
            @Value("${cinem.rag.timeout-ms:30000}") int timeoutMs) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(3000);
        requestFactory.setReadTimeout(timeoutMs);

        this.restClient = restClientBuilder
                .baseUrl(ragBaseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    @Override
    public BotChatResponse ask(BotChatRequest request) {
        int topK = request.topK() != null ? request.topK() : 4;
        Map<String, Object> payload = Map.of(
                "question", request.question().trim(),
                "top_k", topK
        );

        try {
            BotChatResponse response = restClient.post()
                    .uri("/ask")
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(BotChatResponse.class);

            if (response == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "CinemBot không nhận được phản hồi từ dịch vụ RAG."
                );
            }

            return new BotChatResponse(
                    response.question(),
                    response.answer(),
                    response.sources() != null ? response.sources() : Collections.emptyList()
            );
        } catch (ResourceAccessException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Dịch vụ CinemBot RAG chưa sẵn sàng. Hãy khởi động 'python -m RAG serve'.",
                    ex
            );
        } catch (RestClientResponseException ex) {
            HttpStatus status = ex.getStatusCode().is4xxClientError()
                    ? HttpStatus.BAD_REQUEST
                    : HttpStatus.SERVICE_UNAVAILABLE;
            String body = ex.getResponseBodyAsString();
            String detail = (body != null && !body.isBlank()) ? body : ex.getStatusText();
            throw new ResponseStatusException(
                    status,
                    "Lỗi từ dịch vụ CinemBot RAG: " + detail,
                    ex
            );
        }
    }
}
