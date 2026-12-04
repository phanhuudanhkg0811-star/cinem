package com.example.cinem.common.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpServletResponseWrapper;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Declares UTF-8 on JSON responses for clients with legacy charset detection. */
@Component
public class Utf8JsonResponseFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        HttpServletResponseWrapper wrapper = new HttpServletResponseWrapper(response) {
            @Override
            public void setContentType(String contentType) {
                super.setContentType(withUtf8Charset(contentType));
            }

            @Override
            public void setHeader(String name, String value) {
                super.setHeader(name, isContentType(name) ? withUtf8Charset(value) : value);
            }

            @Override
            public void addHeader(String name, String value) {
                super.addHeader(name, isContentType(name) ? withUtf8Charset(value) : value);
            }
        };
        wrapper.setCharacterEncoding(StandardCharsets.UTF_8.name());
        filterChain.doFilter(request, wrapper);
    }

    private static boolean isContentType(String name) {
        return "content-type".equalsIgnoreCase(name);
    }

    private static String withUtf8Charset(String contentType) {
        if (contentType == null) {
            return null;
        }
        String lower = contentType.toLowerCase(Locale.ROOT);
        if (lower.startsWith("application/json") && !lower.contains("charset=")) {
            return contentType + ";charset=UTF-8";
        }
        return contentType;
    }
}
