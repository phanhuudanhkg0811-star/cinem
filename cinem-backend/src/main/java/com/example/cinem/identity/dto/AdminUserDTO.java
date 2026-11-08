package com.example.cinem.identity.dto;

import com.example.cinem.identity.entity.AuthProvider;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;

import java.time.Instant;

public record AdminUserDTO(
        Long id,
        String email,
        String fullName,
        String phoneNumber,
        Role role,
        UserStatus status,
        AuthProvider authProvider,
        Instant createdAt
) {
}
