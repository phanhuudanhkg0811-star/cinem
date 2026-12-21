package com.example.cinem.bot.repository;

import com.example.cinem.bot.entity.BotChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BotChatMessageRepository extends JpaRepository<BotChatMessage, Long> {

    /** Newest first; callers reverse to chronological order. */
    List<BotChatMessage> findByUserIdOrderByIdDesc(Long userId, Pageable pageable);

    long deleteByUserId(Long userId);

    /** Drop everything older than the newest {@code keepFromId} message of a user. */
    @Modifying
    @Query("DELETE FROM BotChatMessage m WHERE m.userId = :userId AND m.id < :keepFromId")
    int deleteOlderThan(@Param("userId") Long userId, @Param("keepFromId") Long keepFromId);
}
