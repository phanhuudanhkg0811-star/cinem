package com.example.cinem.catalog.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class MovieSearchTextTest {

    @Test
    void normalize_blankIsNull() {
        assertNull(MovieSearchText.normalize("   "));
        assertNull(MovieSearchText.normalize(""));
        assertNull(MovieSearchText.normalize(null));
    }

    @Test
    void normalize_trims() {
        assertEquals("dune", MovieSearchText.normalize("  dune "));
    }

    @Test
    void escapeLike_escapesWildcardsAndBackslash() {
        assertEquals("100\\%", MovieSearchText.escapeLike("100%"));
        assertEquals("a\\_b", MovieSearchText.escapeLike("a_b"));
        assertEquals("a\\\\b", MovieSearchText.escapeLike("a\\b"));
        assertEquals("plain", MovieSearchText.escapeLike("plain"));
    }
}
