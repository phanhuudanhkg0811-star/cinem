package com.example.cinem.bot.dto;

public record BotSourceDTO(
    Integer citation,
    Double score,
    String chunk_id,
    String source,
    String text,
    Integer start,
    Integer end
) {
}
