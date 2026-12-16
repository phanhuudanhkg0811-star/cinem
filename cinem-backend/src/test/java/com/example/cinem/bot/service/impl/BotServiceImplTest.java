package com.example.cinem.bot.service.impl;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;
import com.example.cinem.bot.dto.BotChatTurn;
import com.example.cinem.bot.service.BotHistoryService;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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
            BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), mock(BotHistoryService.class), baseUrl, 5000);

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
            BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), mock(BotHistoryService.class), baseUrl, 5000);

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
            BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), mock(BotHistoryService.class), baseUrl, 5000);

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
        BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), mock(BotHistoryService.class), "http://127.0.0.1:19999", 1000);

        assertThatThrownBy(() -> service.ask(new BotChatRequest("Co phim gi hot?", null)))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }

    @Test
    @DisplayName("UC06: ask() forwards conversation history to RAG only when present")
    @SuppressWarnings("unchecked")
    void ask_forwardsHistoryWhenPresent() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        AtomicReference<String> received = new AtomicReference<>();
        server.createContext("/ask", exchange -> {
            received.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] bytes = "{\"question\":\"q\",\"answer\":\"a [1].\",\"sources\":[]}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();

        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), mock(BotHistoryService.class), baseUrl, 5000);
            ObjectMapper mapper = new ObjectMapper();

            service.ask(new BotChatRequest("Con thu 7 thi sao?", 4, List.of(
                    new BotChatTurn("user", " Phim Dune chieu may gio? "),
                    new BotChatTurn("assistant", "Dune chieu luc 20:00 [1]."))));
            Map<String, Object> withHistory = mapper.readValue(received.get(), Map.class);
            assertThat((List<Map<String, Object>>) withHistory.get("history"))
                    .containsExactly(
                            Map.of("role", "user", "content", "Phim Dune chieu may gio?"),
                            Map.of("role", "assistant", "content", "Dune chieu luc 20:00 [1]."));

            service.ask(new BotChatRequest("Phim nao hay?", 4));
            Map<String, Object> withoutHistory = mapper.readValue(received.get(), Map.class);
            assertThat(withoutHistory).doesNotContainKey("history");
        } finally {
            server.stop(0);
        }
    }

    @Test
    @DisplayName("UC06: logged-in user gets stored history as context and the exchange is saved")
    @SuppressWarnings("unchecked")
    void ask_loggedInUser_usesStoredHistoryAndSavesExchange() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        AtomicReference<String> received = new AtomicReference<>();
        server.createContext("/ask", exchange -> {
            received.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] bytes = "{\"question\":\"q\",\"answer\":\"Rosetta dai 95 phut [1].\",\"sources\":[]}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();

        try {
            BotHistoryService history = mock(BotHistoryService.class);
            when(history.recentTurns(7L)).thenReturn(List.of(
                    new BotChatTurn("user", "Phim Rosetta duoc may sao?"),
                    new BotChatTurn("assistant", "4.6/5 [1].")));
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), history, baseUrl, 5000);

            // A client-sent history is ignored for accounts: the stored one is authoritative.
            BotChatResponse res = service.ask(new BotChatRequest(" Phim do dai bao lau? ", 4,
                    List.of(new BotChatTurn("user", "forged"))), 7L);

            Map<String, Object> sent = new ObjectMapper().readValue(received.get(), Map.class);
            assertThat((List<Map<String, Object>>) sent.get("history")).containsExactly(
                    Map.of("role", "user", "content", "Phim Rosetta duoc may sao?"),
                    Map.of("role", "assistant", "content", "4.6/5 [1]."));
            verify(history).saveExchange(eq(7L), eq("Phim do dai bao lau?"), eq(res));
        } finally {
            server.stop(0);
        }
    }

    @Test
    @DisplayName("UC06: a failed answer is not saved to the user's history")
    void ask_loggedInUser_failureIsNotSaved() {
        BotHistoryService history = mock(BotHistoryService.class);
        BotServiceImpl service = new BotServiceImpl(new ObjectMapper(), history, "http://127.0.0.1:19999", 1000);

        assertThatThrownBy(() -> service.ask(new BotChatRequest("Phim nao hay?", 4), 7L))
                .isInstanceOf(ResponseStatusException.class);
        verify(history, never()).saveExchange(anyLong(), anyString(), any());
    }
}
