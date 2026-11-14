package com.example.cinem.bot.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BotChatRequest(
    @NotBlank(message = "Câu hỏi không được để trống")
    @Size(max = 500, message = "Câu hỏi tối đa 500 ký tự")
    String question,

    @Min(value = 1, message = "topK tối thiểu là 1")
    @Max(value = 10, message = "topK tối đa là 10")
    Integer topK
) {
}
