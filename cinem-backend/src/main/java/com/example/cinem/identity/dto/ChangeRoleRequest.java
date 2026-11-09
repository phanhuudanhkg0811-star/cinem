package com.example.cinem.identity.dto;

import com.example.cinem.identity.entity.Role;
import jakarta.validation.constraints.NotNull;

public record ChangeRoleRequest(@NotNull Role role) {
}
