package com.example.cinem.identity.dto;

import com.example.cinem.identity.entity.*;

import java.time.Instant;
import java.time.LocalDate;

public record UserProfileResponse(
        Long id,
        String email,
        String fullName,
        String phoneNumber,
        Role role,
        UserStatus status,
        AuthProvider authProvider,
        String avatarUrl,
        LocalDate dateOfBirth,
        Gender gender,
        Long preferredCinemaId,
        Instant createdAt
) {
    public static UserProfileResponse from(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPhoneNumber(),
                user.getRole(),
                user.getStatus(),
                user.getAuthProvider(),
                user.getAvatarUrl(),
                user.getDateOfBirth(),
                user.getGender(),
                user.getPreferredCinemaId(),
                user.getCreatedAt()
        );
    }
}

