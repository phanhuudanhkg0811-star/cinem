package com.example.cinem.bot.service;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;

public interface BotService {

    /**
     * Answer a question. For a logged-in user ({@code userId} not null) the
     * conversation context is read from, and the exchange saved to, the
     * stored history; guests send their own recent turns in the request.
     */
    BotChatResponse ask(BotChatRequest request, Long userId);

    default BotChatResponse ask(BotChatRequest request) {
        return ask(request, null);
    }
}
