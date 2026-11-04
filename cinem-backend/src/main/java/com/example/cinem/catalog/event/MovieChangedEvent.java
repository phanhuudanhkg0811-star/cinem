package com.example.cinem.catalog.event;

/** Published after a catalog change so other components (e.g. RAG indexing) can react. */
public record MovieChangedEvent(Long movieId, ChangeType changeType) {

    public enum ChangeType {
        CREATED,
        UPDATED,
        STATUS_CHANGED,
        ARCHIVED
    }
}
