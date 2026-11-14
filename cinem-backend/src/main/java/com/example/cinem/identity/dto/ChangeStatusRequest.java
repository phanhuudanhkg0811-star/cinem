package com.example.cinem.identity.dto;

import com.example.cinem.identity.entity.UserStatus;
import jakarta.validation.constraints.NotNull;

public record ChangeStatusRequest(@NotNull UserStatus status) {
}
