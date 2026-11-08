package com.example.cinem.identity.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;

@ExtendWith(MockitoExtension.class)
class UserManagementControllerTest {

    @Mock UserAccountService userAccountService;

    @Test
    @SuppressWarnings("unchecked")
    void passesActorIdFromPrincipal() {
        UserManagementController controller = new UserManagementController(userAccountService);
        UserPrincipal principal = UserPrincipal.builder().id(42L).build();
        AdminUserDTO dto = org.mockito.Mockito.mock(AdminUserDTO.class);
        PageResponse<AdminUserDTO> page = org.mockito.Mockito.mock(PageResponse.class);
        when(userAccountService.changeRole(5L, Role.ROLE_STAFF, 42L)).thenReturn(dto);
        when(userAccountService.changeStatus(5L, UserStatus.LOCKED, 42L)).thenReturn(dto);
        when(userAccountService.listUsers(Role.ROLE_STAFF, null, "abc", 1, 20)).thenReturn(page);

        ResponseEntity<ApiResponse<AdminUserDTO>> role =
                controller.changeRole(5L, new ChangeRoleRequest(Role.ROLE_STAFF), principal);
        ResponseEntity<ApiResponse<AdminUserDTO>> status =
                controller.changeStatus(5L, new ChangeStatusRequest(UserStatus.LOCKED), principal);
        ResponseEntity<ApiResponse<PageResponse<AdminUserDTO>>> list =
                controller.list(Role.ROLE_STAFF, null, "abc", 1, 20);

        assertThat(role.getBody().data()).isSameAs(dto);
        assertThat(status.getBody().data()).isSameAs(dto);
        assertThat(list.getBody().data()).isSameAs(page);
        verify(userAccountService).changeRole(5L, Role.ROLE_STAFF, 42L);
        verify(userAccountService).changeStatus(5L, UserStatus.LOCKED, 42L);
    }

    @Test
    void allEndpointsRequireAdmin() {
        List<Method> mappings = Arrays.stream(UserManagementController.class.getDeclaredMethods())
                .filter(m -> m.isAnnotationPresent(GetMapping.class)
                        || m.isAnnotationPresent(PostMapping.class)
                        || m.isAnnotationPresent(PutMapping.class))
                .toList();
        assertThat(mappings).hasSize(3);
        assertThat(mappings).allSatisfy(m -> assertThat(m.isAnnotationPresent(PreAuthAdmin.class))
                .as(m.getName()).isTrue());
    }
}
