package com.example.cinem.bot.controller;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;
import com.example.cinem.bot.dto.BotSourceDTO;
import com.example.cinem.bot.service.BotHistoryService;
import com.example.cinem.bot.service.BotService;
import com.example.cinem.common.exception.GlobalExceptionHandler;
import com.example.cinem.common.exception.TooManyRequestsException;
import com.example.cinem.common.service.RedisRateLimiterService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class BotControllerTest {

    @Mock
    private BotService botService;

    @Mock
    private BotHistoryService historyService;

    @Mock
    private RedisRateLimiterService rateLimiterService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new BotController(botService, historyService, rateLimiterService))
                // Resolve @AuthenticationPrincipal as in the app (null when anonymous).
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("POST /bot/chat returns 200 OK with answer and RAG sources")
    void chat_validQuestion_returns200() throws Exception {
        BotChatResponse mockReply = new BotChatResponse(
                "Phim nào hay?",
                "Khán giả khen ngợi diễn xuất phim Dune 2 [1].",
                List.of(new BotSourceDTO(1, 0.89, "rev-1", "REVIEW", "Dune 2 Review", "Đánh giá phim: Dune 2",
                        0, 0, 19, "Diễn xuất ấn tượng", 0, 19))
        );
        when(botService.ask(any(BotChatRequest.class), isNull())).thenReturn(mockReply);

        mockMvc.perform(post("/bot/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"Phim nào hay?\",\"topK\":4}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.answer").exists())
                .andExpect(jsonPath("$.data.sources[0].citation").value(1));
    }

    @Test
    @DisplayName("POST /bot/chat returns 400 Bad Request when question is blank")
    void chat_blankQuestion_returns400() throws Exception {
        mockMvc.perform(post("/bot/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data.question").exists());
    }

    @Test
    @DisplayName("Plan 08: POST /bot/chat returns 429 Too Many Requests with Retry-After when rate limit exceeded")
    void chat_rateLimitExceeded_returns429() throws Exception {
        doThrow(new TooManyRequestsException("Bạn đang gửi câu hỏi cho CinemBot quá nhanh. Vui lòng thử lại sau 25 giây.", 25L))
                .when(rateLimiterService).checkBotChatLimit(any());

        mockMvc.perform(post("/bot/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"Phim nào hay?\",\"topK\":4}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "25"))
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("GET/DELETE /bot/history return 401 without a logged-in user")
    void history_withoutUser_returns401() throws Exception {
        mockMvc.perform(get("/bot/history")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/bot/history")).andExpect(status().isUnauthorized());
        verifyNoInteractions(historyService);
    }

    @Test
    @DisplayName("B017: POST /bot/chat returns HTTP 503 (not 500) when RAG service is unavailable")
    void chat_ragUnavailable_returns503() throws Exception {
        when(botService.ask(any(BotChatRequest.class), isNull()))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Dịch vụ CinemBot RAG chưa sẵn sàng. Hãy khởi động 'python -m RAG serve'."));

        mockMvc.perform(post("/bot/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"Chính sách hoàn vé?\",\"topK\":4}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Dịch vụ CinemBot RAG chưa sẵn sàng. Hãy khởi động 'python -m RAG serve'."));
    }

    @Test
    @DisplayName("B017: POST /bot/chat preserves ResponseStatusException status code (502 Bad Gateway)")
    void chat_ragEmptyBody_returns502() throws Exception {
        when(botService.ask(any(BotChatRequest.class), isNull()))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "CinemBot không nhận được phản hồi từ dịch vụ RAG."));

        mockMvc.perform(post("/bot/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"Phim hôm nay?\",\"topK\":4}"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("CinemBot không nhận được phản hồi từ dịch vụ RAG."));
    }
}
