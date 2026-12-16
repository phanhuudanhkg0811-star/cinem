package com.example.cinem.bot.dto;

import java.time.Instant;
import java.util.List;

/** A stored chat message returned to the widget. */
public record BotHistoryMessageDTO(
    Long id,
    String role,
    String content,
    List<BotSourceDTO> sources,
    Instant createdAt
) {
}
