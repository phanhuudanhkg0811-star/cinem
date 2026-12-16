package com.example.cinem.bot.controller;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;
import com.example.cinem.bot.dto.BotHistoryMessageDTO;
import com.example.cinem.bot.service.BotHistoryService;
import com.example.cinem.bot.service.BotService;
import com.example.cinem.common.exception.UnauthorizedException;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.service.RedisRateLimiterService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping({"/bot", "/v1/bot"})
@RequiredArgsConstructor
public class BotController {

    private final BotService botService;
    private final BotHistoryService historyService;
    private final RedisRateLimiterService rateLimiterService;

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<BotChatResponse>> chat(
            @Valid @RequestBody BotChatRequest request,
            HttpServletRequest httpRequest,
            @AuthenticationPrincipal UserPrincipal principal) {
        rateLimiterService.checkBotChatLimit(httpRequest);
        Long userId = principal != null ? principal.getId() : null;  // null: guest
        return ResponseEntity.ok(ApiResponse.ok(botService.ask(request, userId)));
    }

    /** The logged-in user's stored conversation, oldest first. */
    @GetMapping("/history")
    public ResponseEntity<ApiResponse<List<BotHistoryMessageDTO>>> history(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(historyService.getHistory(requireUser(principal))));
    }

    @DeleteMapping("/history")
    public ResponseEntity<ApiResponse<Void>> clearHistory(@AuthenticationPrincipal UserPrincipal principal) {
        historyService.clear(requireUser(principal));
        return ResponseEntity.ok(ApiResponse.ok("Đã xoá lịch sử trò chuyện với CinemBot.", null));
    }

    private static Long requireUser(UserPrincipal principal) {
        if (principal == null || principal.getId() == null) {
            throw new UnauthorizedException("Bạn cần đăng nhập để xem lịch sử trò chuyện.");
        }
        return principal.getId();
    }
}
