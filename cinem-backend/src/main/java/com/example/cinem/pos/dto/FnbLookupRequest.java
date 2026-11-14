package com.example.cinem.pos.dto;

import jakarta.validation.constraints.Size;

/** Exactly one of the two fields must be provided (checked in the service). */
public record FnbLookupRequest(
        @Size(max = 512, message = "Dữ liệu mã QR quá dài")
        String qrPayload,

        @Size(max = 64, message = "Mã tối đa 64 ký tự")
        String code
) {}
