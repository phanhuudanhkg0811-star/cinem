package com.example.cinem.engagement.event;

/** Published after a review is created, edited or deleted (e.g. so CinemBot re-indexes reviews). */
public record MovieReviewChangedEvent(Long movieId) {
}
