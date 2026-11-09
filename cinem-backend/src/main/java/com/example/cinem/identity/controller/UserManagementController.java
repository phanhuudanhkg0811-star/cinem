package com.example.cinem.identity.controller;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.common.response.ApiResponse;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuthAdmin;
import com.example.cinem.identity.dto.AdminUserDTO;
import com.example.cinem.identity.dto.ChangeRoleRequest;
import com.example.cinem.identity.dto.ChangeStatusRequest;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;
import com.example.cinem.identity.service.UserAccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/admin/users")
@RequiredArgsConstructor
public class UserManagementController {

    private final UserAccountService userAccountService;

    @GetMapping
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<PageResponse<AdminUserDTO>>> list(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách người dùng thành công.",
                userAccountService.listUsers(role, status, keyword, page, limit)));
    }

    @PutMapping("/{id}/role")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<AdminUserDTO>> changeRole(
            @PathVariable Long id,
            @Valid @RequestBody ChangeRoleRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật vai trò người dùng thành công.",
                userAccountService.changeRole(id, request.role(), principal.getId())));
    }

    @PutMapping("/{id}/status")
    @PreAuthAdmin
    public ResponseEntity<ApiResponse<AdminUserDTO>> changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody ChangeStatusRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái người dùng thành công.",
                userAccountService.changeStatus(id, request.status(), principal.getId())));
    }
}
