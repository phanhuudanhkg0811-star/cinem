package com.example.cinem.bot.dto;

public record BotSourceDTO(
    Integer citation,
    Double score,
    String chunk_id,
    String source_type,
    String source,
    String label,
    Integer chunk_index,
    Integer chunk_start,
    Integer chunk_end,
    String text,
    Integer start,
    Integer end
) {
    public BotSourceDTO(
            Integer citation,
            Double score,
            String chunk_id,
            String source,
            String text,
            Integer start,
            Integer end
    ) {
        this(citation, score, chunk_id, null, source, null,
                null, start, end, text, start, end);
    }
}
