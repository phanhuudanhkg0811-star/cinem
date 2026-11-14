package com.example.cinem.identity.service;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.identity.dto.AdminUserDTO;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;

public interface UserAccountService {

    PageResponse<AdminUserDTO> listUsers(Role role, UserStatus status, String keyword, int page, int limit);

    AdminUserDTO changeRole(Long targetId, Role role, Long actorId);

    AdminUserDTO changeStatus(Long targetId, UserStatus status, Long actorId);
}
