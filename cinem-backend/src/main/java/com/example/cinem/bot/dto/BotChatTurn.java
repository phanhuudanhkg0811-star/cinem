package com.example.cinem.bot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** One earlier chat turn sent back to CinemBot so follow-up questions keep their context. */
public record BotChatTurn(
    @NotBlank(message = "Vai trò của lượt hội thoại không được để trống")
    @Pattern(regexp = "user|assistant", message = "Vai trò chỉ nhận user hoặc assistant")
    String role,

    @NotBlank(message = "Nội dung lượt hội thoại không được để trống")
    @Size(max = 2000, message = "Mỗi lượt hội thoại tối đa 2000 ký tự")
    String content
) {
}
