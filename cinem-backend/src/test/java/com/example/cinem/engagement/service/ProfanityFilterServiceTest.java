package com.example.cinem.engagement.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ProfanityFilterServiceTest {

    private ProfanityFilterService profanityFilterService;

    @BeforeEach
    void setUp() {
        profanityFilterService = new ProfanityFilterService();
    }

    @Test
    @DisplayName("Clean text without profanities should pass")
    void testCleanText() {
        String cleanReview = "Phim Dune 2 hình ảnh quá đẹp, kỹ xảo mãn nhãn và âm thanh cực kỳ hoành tráng!";
        assertThat(profanityFilterService.containsProfanity(cleanReview)).isFalse();
    }

    @Test
    @DisplayName("Legitimate words with substrings should not trigger false positives")
    void testNoFalsePositives() {
        String reviewWithSafeWords = "Tôi rất lạc quan về cơ hội đoạt giải Oscar của phim. Buổi sáng đi xem rạp rất vắng và thoải mái.";
        assertThat(profanityFilterService.containsProfanity(reviewWithSafeWords)).isFalse();
    }

    @Test
    @DisplayName("Common Vietnamese swear words should be detected")
    void testVietnameseProfanity() {
        assertThat(profanityFilterService.containsProfanity("Phim xem chán như vcl")).isTrue();
        assertThat(profanityFilterService.containsProfanity("đm phí cả tiền vé")).isTrue();
        assertThat(profanityFilterService.containsProfanity("diễn viên diễn như cặc")).isTrue();
        assertThat(profanityFilterService.containsProfanity("kịch bản như lồn")).isTrue();
        assertThat(profanityFilterService.containsProfanity("đụ má rạp gì nóng thế")).isTrue();
    }

    @Test
    @DisplayName("Obfuscated or dotted profanities should be caught")
    void testObfuscatedProfanity() {
        assertThat(profanityFilterService.containsProfanity("Xem phim này phí tiền v.c.l")).isTrue();
        assertThat(profanityFilterService.containsProfanity("phim đ.m chán thế")).isTrue();
        assertThat(profanityFilterService.containsProfanity("d.c.m rạp chiếu")).isTrue();
    }

    @Test
    @DisplayName("English profanities commonly used should be detected")
    void testEnglishProfanity() {
        assertThat(profanityFilterService.containsProfanity("What the fuck was that movie")).isTrue();
        assertThat(profanityFilterService.containsProfanity("acting was bitch style")).isTrue();
    }

    @Test
    @DisplayName("maskProfanity should replace sensitive words with asterisks")
    void testMaskProfanity() {
        String input = "Phim như vcl";
        String masked = profanityFilterService.maskProfanity(input);
        assertThat(masked).contains("***");
        assertThat(masked).doesNotContainIgnoringCase("vcl");
    }
}

