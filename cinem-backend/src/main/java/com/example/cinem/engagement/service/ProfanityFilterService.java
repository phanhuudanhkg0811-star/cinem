package com.example.cinem.engagement.service;

import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service to detect and filter profanity / sensitive words in Vietnamese and English.
 * Prevents offensive content and fake review harassment.
 */
@Service
public class ProfanityFilterService {

    private static final List<String> SENSITIVE_PATTERNS = List.of(
            // Vulgar / Sexual / Swear words in Vietnamese (with regex patterns)
            "\\b[dđ][.\\s_-]*[m][.\\s_-]*[aàáảãạ]?\\b",                       // dm, d.m, d m, đm, đma, đ mẹ
            "\\b[dđ][.\\s_-]*[c][.\\s_-]*[m][.\\s_-]*[aàáảãạ]?\\b",           // dcm, đcm, đ.c.m
            "\\b[v][.\\s_-]*[c][.\\s_-]*[l]\\b",                               // vcl, v.c.l
            "\\b[v][.\\s_-]*[k][.\\s_-]*[l]\\b",                               // vkl, v.k.l
            "\\b[v][.\\s_-]*[l]\\b",                                           // vl, v.l
            "\\bc[.\\s_-]*l[.\\s_-]*g[.\\s_-]*t\\b",                           // clgt
            "\\bl[oồô0][.\\s_-]*n\\b",                                         // lon, lồn, l0n
            "\\bc[aặă4][.\\s_-]*c\\b",                                         // cac, cặc, c4c
            "\\bbu[ồòo][.\\s_-]*i\\b",                                         // buoi, buồi (never matches buổi)
            "\\b[dđ]ụ([.\\s_-]*(má|mẹ|bà|cả))?\\b",                           // đụ, đụ má, đụ mẹ
            "\\b[dđ]u[.\\s_-]*m[aáàảãạ]\\b",                                   // du ma, du má
            "\\b[dđ]u[.\\s_-]*m[eẹ]\\b",                                       // du me, du mẹ
            "\\b[dđ][eệ][.\\s_-]*t\\b",                                        // đệt, det
            "\\b[dđ]ĩ\\b",                                                     // đĩ
            "\\bcon[.\\s_-]*[dđ][iĩí]\\b",                                     // con đĩ
            "\\bm[eẹ][.\\s_-]*m[aàáảãạ]y\\b",                                 // mẹ mày
            "\\bm[eẹ][.\\s_-]*k[iIí][eế]p\\b",                                 // mẹ kiếp
            "\\bth[aăằ]ng[.\\s_-]*ch[oó]\\b",                                  // thằng chó
            "\\bch[oó][.\\s_-]*ch[eế]t\\b",                                    // chó chết
            "\\b[dđ][aậ]u[.\\s_-]*m[aáàảãạ]\\b",                               // đậu má, dau ma
            "\\bc[uủ][.\\s_-]*k[eặ]c\\b",                                      // củ kẹc
            "\\bb[iIì][t][c][h]\\b",                                           // bitch
            "\\bf[uU][c][k]\\b",                                               // fuck
            "\\ba[sS]{2}[hH][oO][lL][eE]\\b"                                   // asshole
    );

    private final List<Pattern> compiledPatterns;

    public ProfanityFilterService() {
        List<Pattern> patterns = new ArrayList<>();
        for (String regex : SENSITIVE_PATTERNS) {
            // UNICODE_CHARACTER_CLASS: since JDK 19, \b is ASCII-only by default and misses words starting with "đ"
            patterns.add(Pattern.compile(regex,
                    Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS));
        }
        this.compiledPatterns = Collections.unmodifiableList(patterns);
    }

    /**
     * Checks if the given text contains any profanity or sensitive words.
     *
     * @param text input text to analyze
     * @return true if profanity found, false otherwise
     */
    public boolean containsProfanity(String text) {
        if (text == null || text.isBlank()) {
            return false;
        }

        String normalized = normalizeText(text);

        for (Pattern pattern : compiledPatterns) {
            if (pattern.matcher(normalized).find()) {
                return true;
            }
        }
        return false;
    }

    /**
     * Finds list of matched profanity tokens in text.
     */
    public List<String> findProfanities(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }

        String normalized = normalizeText(text);
        List<String> found = new ArrayList<>();

        for (Pattern pattern : compiledPatterns) {
            Matcher matcher = pattern.matcher(normalized);
            while (matcher.find()) {
                found.add(matcher.group());
            }
        }
        return found;
    }

    /**
     * Masks profanities with asterisks.
     */
    public String maskProfanity(String text) {
        if (text == null || text.isBlank()) {
            return text;
        }

        String result = text;
        for (Pattern pattern : compiledPatterns) {
            Matcher matcher = pattern.matcher(result);
            result = matcher.replaceAll("***");
        }
        return result;
    }

    private String normalizeText(String input) {
        // Standardize accented unicode forms (NFC)
        return Normalizer.normalize(input, Normalizer.Form.NFC);
    }
}
