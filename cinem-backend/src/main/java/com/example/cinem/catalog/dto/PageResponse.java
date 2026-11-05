package com.example.cinem.catalog.dto;

import org.springframework.data.domain.Page;

import java.util.List;

/** Paged response: page starts at 1. */
public record PageResponse<T>(
        List<T> items,
        int page,
        int limit,
        long totalItems,
        int totalPages
) {
    public static <T> PageResponse<T> of(List<T> items, Page<?> source) {
        return new PageResponse<>(
                items,
                source.getNumber() + 1,
                source.getSize(),
                source.getTotalElements(),
                source.getTotalPages());
    }
}
