package com.example.cinem.bot.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record BotChatRequest(
    @NotBlank(message = "Câu hỏi không được để trống")
    @Size(max = 500, message = "Câu hỏi tối đa 500 ký tự")
    String question,

    @Min(value = 1, message = "topK tối thiểu là 1")
    @Max(value = 6, message = "topK tối đa là 6")
    Integer topK,

    /** Earlier turns, oldest first; optional and only used for guests. */
    @Size(max = 20, message = "Lịch sử hội thoại tối đa 20 tin nhắn")
    List<@Valid BotChatTurn> history
) {
    /** Backwards-compatible constructor for callers without conversation history. */
    public BotChatRequest(String question, Integer topK) {
        this(question, topK, null);
    }
}
