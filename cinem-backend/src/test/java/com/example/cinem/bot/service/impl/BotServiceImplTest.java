package com.example.cinem.bot.service.impl;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class BotServiceImplTest {

    @Test
    @DisplayName("UC06: ask() relays question and parses RAG answer with citations")
    void ask_validResponse_returnsAnswerAndSources() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        String payload = """
                {
                  "question": "Phim nao hay?",
                  "answer": "Khan gia khen Dune 2 [1].",
                  "sources": [
                    {"citation": 1, "score": 0.91, "chunk_id": "rev-1", "source": "Review", "text": "Am thanh xuat sac", "start": 0, "end": 18}
                  ]
                }
                """;
        server.createContext("/ask", exchange -> {
            byte[] bytes = payload.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();

        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), baseUrl, 5000);

            BotChatResponse res = service.ask(new BotChatRequest("  Phim nao hay? ", 4));

            assertThat(res.answer()).isEqualTo("Khan gia khen Dune 2 [1].");
            assertThat(res.sources()).hasSize(1);
            assertThat(res.sources().get(0).citation()).isEqualTo(1);
            assertThat(res.sources().get(0).score()).isEqualTo(0.91);
        } finally {
            server.stop(0);
        }
    }

    @Test
    @DisplayName("UC06: ask() throws 503 Service Unavailable when RAG server returns error")
    void ask_ragServer503_throwsServiceUnavailable() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        String errBody = "{\"error\":\"Chua co chi muc RAG\"}";
        server.createContext("/ask", exchange -> {
            byte[] bytes = errBody.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(503, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();

        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), baseUrl, 5000);

            assertThatThrownBy(() -> service.ask(new BotChatRequest("Phim nao hay?", 4)))
                    .isInstanceOf(ResponseStatusException.class)
                    .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                            .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE))
                    .satisfies(ex -> assertThat(((ResponseStatusException) ex).getReason())
                            .doesNotContain("Chua co chi muc RAG"));
        } finally {
            server.stop(0);
        }
    }

    @Test
    @DisplayName("UC06: ask() returns only the RAG validation message on 400")
    void ask_ragServer400_returnsValidationMessageOnly() throws Exception {
        HttpServer server = startRagServer(400, "{\"error\":\"top_k không hợp lệ.\"}");
        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), baseUrl, 5000);

            assertThatThrownBy(() -> service.ask(new BotChatRequest("Phim nao hay?", 4)))
                    .isInstanceOf(ResponseStatusException.class)
                    .satisfies(ex -> {
                        ResponseStatusException error = (ResponseStatusException) ex;
                        assertThat(error.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
                        assertThat(error.getReason()).isEqualTo("top_k không hợp lệ.");
                    });
        } finally {
            server.stop(0);
        }
    }

    private static HttpServer startRagServer(int status, String body) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/ask", exchange -> {
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");
            exchange.sendResponseHeaders(status, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();
        return server;
    }

    @Test
    @DisplayName("UC06: ask() throws 503 Service Unavailable when RAG server is unreachable")
    void ask_ragUnreachable_throwsServiceUnavailable() {
        BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), "http://127.0.0.1:19999", 1000);

        assertThatThrownBy(() -> service.ask(new BotChatRequest("Co phim gi hot?", null)))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }
}
