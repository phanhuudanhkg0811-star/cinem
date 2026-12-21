package com.example.cinem.bot.service;

import com.example.cinem.bot.dto.BotChatResponse;
import com.example.cinem.bot.dto.BotChatTurn;
import com.example.cinem.bot.dto.BotHistoryMessageDTO;

import java.util.List;

/** Stored CinemBot conversations of logged-in users. */
public interface BotHistoryService {

    /** Latest turns sent to the RAG service as conversation context, oldest first. */
    List<BotChatTurn> recentTurns(Long userId);

    /** Save a question and the bot's answer, trimming the oldest messages past the cap. */
    void saveExchange(Long userId, String question, BotChatResponse response);

    /** Messages shown in the chat widget, oldest first. */
    List<BotHistoryMessageDTO> getHistory(Long userId);

    void clear(Long userId);
}
