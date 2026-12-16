package com.example.cinem.bot.service.impl;

import com.example.cinem.bot.dto.BotChatResponse;
import com.example.cinem.bot.dto.BotChatTurn;
import com.example.cinem.bot.dto.BotHistoryMessageDTO;
import com.example.cinem.bot.dto.BotSourceDTO;
import com.example.cinem.bot.entity.BotChatMessage;
import com.example.cinem.bot.repository.BotChatMessageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Pageable;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.LongStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class BotHistoryServiceImplTest {

    private BotChatMessageRepository repository;
    private BotHistoryServiceImpl service;

    @BeforeEach
    void setUp() {
        repository = mock(BotChatMessageRepository.class);
        service = new BotHistoryServiceImpl(repository, new ObjectMapper());
    }

    private static BotChatMessage message(long id, String role, String content) {
        return BotChatMessage.builder().id(id).userId(7L).role(role).content(content).build();
    }

    @Test
    @DisplayName("recentTurns returns the latest messages oldest first, capped at the context size")
    void recentTurns_chronologicalAndCapped() {
        when(repository.findByUserIdOrderByIdDesc(eq(7L), any(Pageable.class))).thenReturn(List.of(
                message(3, "user", "Phim do dai bao lau?"),
                message(2, "assistant", "4.6/5"),
                message(1, "user", "Phim Rosetta may sao?")));

        List<BotChatTurn> turns = service.recentTurns(7L);

        assertThat(turns).extracting(BotChatTurn::content)
                .containsExactly("Phim Rosetta may sao?", "4.6/5", "Phim do dai bao lau?");
        ArgumentCaptor<Pageable> page = ArgumentCaptor.forClass(Pageable.class);
        verify(repository).findByUserIdOrderByIdDesc(eq(7L), page.capture());
        assertThat(page.getValue().getPageSize()).isEqualTo(BotHistoryServiceImpl.CONTEXT_MESSAGES);
    }

    @Test
    @DisplayName("saveExchange stores the question and the answer with its sources")
    void saveExchange_storesBothTurns() {
        when(repository.findByUserIdOrderByIdDesc(eq(7L), any(Pageable.class))).thenReturn(List.of());
        BotChatResponse answer = new BotChatResponse("q", "Rosetta 95 phut [1].", List.of(
                new BotSourceDTO(1, null, "c1", "MOVIE_LIST", "database:movies", "Danh sach phim",
                        null, 0, 10, "Rosetta", 0, 10)));

        service.saveExchange(7L, "Phim do dai bao lau?", answer);

        ArgumentCaptor<BotChatMessage> saved = ArgumentCaptor.forClass(BotChatMessage.class);
        verify(repository, times(2)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(BotChatMessage::getRole).containsExactly("user", "assistant");
        assertThat(saved.getAllValues().get(1).getSourcesJson()).hasSize(1);
        assertThat(saved.getAllValues().get(1).getSourcesJson().get(0)).containsEntry("label", "Danh sach phim");
        verify(repository, never()).deleteOlderThan(anyLong(), anyLong());
    }

    @Test
    @DisplayName("saveExchange trims messages beyond the per-account cap")
    void saveExchange_trimsOldMessages() {
        List<BotChatMessage> full = new ArrayList<>(LongStream
                .rangeClosed(1, BotHistoryServiceImpl.MAX_STORED_MESSAGES)
                .map(i -> 1000 - i)
                .mapToObj(id -> message(id, "user", "m" + id))
                .toList());
        when(repository.findByUserIdOrderByIdDesc(eq(7L), any(Pageable.class))).thenReturn(full);

        service.saveExchange(7L, "q", new BotChatResponse("q", "a", List.of()));

        verify(repository).deleteOlderThan(7L, full.get(full.size() - 1).getId());
    }

    @Test
    @DisplayName("getHistory maps stored sources back to DTOs")
    void getHistory_mapsSources() {
        BotChatMessage answer = message(2, "assistant", "Rosetta [1].");
        answer.setSourcesJson(List.of(Map.of("citation", 1, "label", "Phim: Rosetta", "text", "95 phut")));
        when(repository.findByUserIdOrderByIdDesc(eq(7L), any(Pageable.class)))
                .thenReturn(List.of(answer, message(1, "user", "Rosetta dai bao lau?")));

        List<BotHistoryMessageDTO> history = service.getHistory(7L);

        assertThat(history).extracting(BotHistoryMessageDTO::role).containsExactly("user", "assistant");
        assertThat(history.get(0).sources()).isEmpty();
        assertThat(history.get(1).sources()).singleElement()
                .satisfies(source -> {
                    assertThat(source.citation()).isEqualTo(1);
                    assertThat(source.label()).isEqualTo("Phim: Rosetta");
                });
    }

    @Test
    @DisplayName("clear deletes every message of the account")
    void clear_deletesAccountMessages() {
        service.clear(7L);
        verify(repository).deleteByUserId(7L);
    }
}
