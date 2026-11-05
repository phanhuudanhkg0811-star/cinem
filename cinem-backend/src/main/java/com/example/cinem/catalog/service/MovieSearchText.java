package com.example.cinem.catalog.service;

/** Helpers for turning raw user search input into safe SQL LIKE input. */
public final class MovieSearchText {

    private MovieSearchText() {
    }

    /** Trims the input; returns null when it is null or blank. */
    public static String normalize(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    /** Escapes backslash, percent and underscore so they match literally (escape char is backslash). */
    public static String escapeLike(String text) {
        if (text == null) {
            return null;
        }
        return text.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
