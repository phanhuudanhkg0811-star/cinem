package com.example.cinem.pos.dto;

public record FnbItemResponse(
        Long id,
        String itemName,
        String itemType,
        Integer unitPrice,
        Integer stockQuantity,
        Boolean isAvailable,
        String imageUrl
) {}

