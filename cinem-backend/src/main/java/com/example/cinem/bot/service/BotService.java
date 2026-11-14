package com.example.cinem.bot.service;

import com.example.cinem.bot.dto.BotChatRequest;
import com.example.cinem.bot.dto.BotChatResponse;

public interface BotService {
    BotChatResponse ask(BotChatRequest request);
}
