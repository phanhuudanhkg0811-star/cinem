package com.example.cinem.bot.service.impl;

import com.example.cinem.bot.dto.BotChatResponse;
import com.example.cinem.bot.dto.BotChatTurn;
import com.example.cinem.bot.dto.BotHistoryMessageDTO;
import com.example.cinem.bot.dto.BotSourceDTO;
import com.example.cinem.bot.entity.BotChatMessage;
import com.example.cinem.bot.repository.BotChatMessageRepository;
import com.example.cinem.bot.service.BotHistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BotHistoryServiceImpl implements BotHistoryService {

    /** Messages (user + assistant) sent to the bot as context: the last 10 exchanges. */
    public static final int CONTEXT_MESSAGES = 20;
    /** Messages returned to the widget. */
    public static final int DISPLAY_MESSAGES = 100;
    /** Messages kept per account; older ones are deleted. */
    public static final int MAX_STORED_MESSAGES = 200;
    /** The RAG service truncates each turn further; this keeps payloads bounded. */
    private static final int MAX_CONTEXT_CHARS = 1000;

    private final BotChatMessageRepository repository;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(readOnly = true)
    public List<BotChatTurn> recentTurns(Long userId) {
        return latest(userId, CONTEXT_MESSAGES).stream()
                .map(message -> new BotChatTurn(message.getRole(), truncate(message.getContent())))
                .toList();
    }

    @Override
    @Transactional
    public void saveExchange(Long userId, String question, BotChatResponse response) {
        repository.save(BotChatMessage.builder()
                .userId(userId)
                .role(BotChatMessage.ROLE_USER)
                .content(question)
                .build());
        repository.save(BotChatMessage.builder()
                .userId(userId)
                .role(BotChatMessage.ROLE_ASSISTANT)
                .content(response.answer() == null ? "" : response.answer())
                .sourcesJson(response.sources() == null || response.sources().isEmpty()
                        ? null
                        : objectMapper.convertValue(response.sources(),
                                new TypeReference<List<Map<String, Object>>>() { }))
                .build());

        List<BotChatMessage> kept = repository.findByUserIdOrderByIdDesc(
                userId, PageRequest.of(0, MAX_STORED_MESSAGES));
        if (kept.size() == MAX_STORED_MESSAGES) {
            repository.deleteOlderThan(userId, kept.get(kept.size() - 1).getId());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<BotHistoryMessageDTO> getHistory(Long userId) {
        return latest(userId, DISPLAY_MESSAGES).stream()
                .map(message -> new BotHistoryMessageDTO(
                        message.getId(),
                        message.getRole(),
                        message.getContent(),
                        toSources(message.getSourcesJson()),
                        message.getCreatedAt()))
                .toList();
    }

    @Override
    @Transactional
    public void clear(Long userId) {
        repository.deleteByUserId(userId);
    }

    private List<BotChatMessage> latest(Long userId, int limit) {
        List<BotChatMessage> newestFirst = new ArrayList<>(
                repository.findByUserIdOrderByIdDesc(userId, PageRequest.of(0, limit)));
        Collections.reverse(newestFirst);
        return newestFirst;
    }

    private List<BotSourceDTO> toSources(List<Map<String, Object>> raw) {
        if (raw == null || raw.isEmpty()) {
            return List.of();
        }
        return objectMapper.convertValue(raw, new TypeReference<List<BotSourceDTO>>() { });
    }

    private static String truncate(String content) {
        return content.length() <= MAX_CONTEXT_CHARS ? content : content.substring(0, MAX_CONTEXT_CHARS);
    }
}
