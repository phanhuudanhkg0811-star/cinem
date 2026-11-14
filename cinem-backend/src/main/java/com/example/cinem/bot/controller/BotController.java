package com.example.cinem.bot.controller;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;
import com.example.cinem.bot.service.BotService;
import com.example.cinem.common.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/bot", "/v1/bot"})
@RequiredArgsConstructor
public class BotController {

    private final BotService botService;

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<BotChatResponse>> chat(@Valid @RequestBody BotChatRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(botService.ask(request)));
    }
}
