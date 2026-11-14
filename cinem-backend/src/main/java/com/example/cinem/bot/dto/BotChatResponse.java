package com.example.cinem.bot.dto;

import java.util.List;

public record BotChatResponse(
    String question,
    String answer,
    List<BotSourceDTO> sources
) {
}
