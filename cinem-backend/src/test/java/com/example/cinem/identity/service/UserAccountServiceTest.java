package com.example.cinem.identity.service;

import com.example.cinem.catalog.dto.PageResponse;
import com.example.cinem.common.audit.AuditLogWriter;
import com.example.cinem.common.exception.BadRequestException;
import com.example.cinem.common.exception.ConflictException;
import com.example.cinem.common.exception.ResourceNotFoundException;
import com.example.cinem.identity.dto.AdminUserDTO;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.entity.UserStatus;
import com.example.cinem.identity.repository.RefreshTokenRepository;
import com.example.cinem.identity.repository.UserRepository;
import com.example.cinem.identity.service.impl.UserAccountServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserAccountServiceTest {

    private static final long ACTOR = 1L;

    @Mock
    private UserRepository userRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private AuditLogWriter auditLogWriter;

    private UserAccountServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new UserAccountServiceImpl(userRepository, refreshTokenRepository, auditLogWriter);
    }

    private User user(Long id, Role role, UserStatus status) {
        return User.builder().id(id).email("u" + id + "@x.com").fullName("User " + id)
                .role(role).status(status).build();
    }

    @SuppressWarnings("unchecked")
    @Test
    void listUsers_filtersByRoleStatusAndKeyword() {
        Page<User> page = new PageImpl<>(List.of(user(2L, Role.ROLE_STAFF, UserStatus.ACTIVE)),
                PageRequest.of(0, 20), 1);
        when(userRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);

        PageResponse<AdminUserDTO> res = service.listUsers(Role.ROLE_STAFF, UserStatus.ACTIVE, " Abc ", 1, 20);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        ArgumentCaptor<Specification<User>> spec = ArgumentCaptor.forClass(Specification.class);
        verify(userRepository).findAll(spec.capture(), captor.capture());
        assertThat(spec.getValue()).isNotNull();
        assertThat(captor.getValue()).isEqualTo(PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"))));
        assertThat(res.items()).hasSize(1);
        assertThat(res.page()).isEqualTo(1);
    }

    @Test
    void changeRole_updatesRoleRevokesTokensAndAudits() {
        User target = user(7L, Role.ROLE_STAFF, UserStatus.ACTIVE);
        when(userRepository.findById(7L)).thenReturn(Optional.of(target));

        AdminUserDTO dto = service.changeRole(7L, Role.ROLE_ADMIN, ACTOR);

        assertThat(dto.role()).isEqualTo(Role.ROLE_ADMIN);
        verify(userRepository).save(target);
        verify(refreshTokenRepository).revokeAllUserTokens(target);
        verify(auditLogWriter).record(eq(ACTOR), eq("USER_ROLE_CHANGED"), eq("users"), eq("7"),
                contains("ROLE_STAFF->ROLE_ADMIN"));
    }

    @Test
    void changeRole_sameRoleIsNoOp() {
        User target = user(7L, Role.ROLE_STAFF, UserStatus.ACTIVE);
        when(userRepository.findById(7L)).thenReturn(Optional.of(target));

        AdminUserDTO dto = service.changeRole(7L, Role.ROLE_STAFF, ACTOR);

        assertThat(dto.role()).isEqualTo(Role.ROLE_STAFF);
        verify(userRepository, never()).save(any());
        verifyNoInteractions(refreshTokenRepository, auditLogWriter);
    }

    @Test
    void changeRole_rejectsSelf() {
        assertThatThrownBy(() -> service.changeRole(ACTOR, Role.ROLE_STAFF, ACTOR))
                .isInstanceOf(BadRequestException.class);
        verifyNoInteractions(refreshTokenRepository, auditLogWriter);
    }

    @Test
    void changeRole_rejectsDemotingLastActiveAdmin() {
        User target = user(7L, Role.ROLE_ADMIN, UserStatus.ACTIVE);
        when(userRepository.findById(7L)).thenReturn(Optional.of(target));
        when(userRepository.lockIdsByRoleAndStatus(Role.ROLE_ADMIN, UserStatus.ACTIVE)).thenReturn(List.of(7L));

        assertThatThrownBy(() -> service.changeRole(7L, Role.ROLE_STAFF, ACTOR))
                .isInstanceOf(ConflictException.class);
        verify(userRepository, never()).save(any());
        verifyNoInteractions(refreshTokenRepository, auditLogWriter);
    }

    @Test
    void changeRole_allowsDemotingAdminWhenAnotherActiveAdminExists() {
        User target = user(7L, Role.ROLE_ADMIN, UserStatus.ACTIVE);
        when(userRepository.findById(7L)).thenReturn(Optional.of(target));
        when(userRepository.lockIdsByRoleAndStatus(Role.ROLE_ADMIN, UserStatus.ACTIVE)).thenReturn(List.of(1L, 7L));

        AdminUserDTO dto = service.changeRole(7L, Role.ROLE_STAFF, ACTOR);

        assertThat(dto.role()).isEqualTo(Role.ROLE_STAFF);
        verify(userRepository).save(target);
    }

    @Test
    void mutations_lockActiveAdminsBeforeLoadingTarget() {
        User target = user(7L, Role.ROLE_STAFF, UserStatus.ACTIVE);
        when(userRepository.findById(7L)).thenReturn(Optional.of(target));
        when(userRepository.lockIdsByRoleAndStatus(Role.ROLE_ADMIN, UserStatus.ACTIVE)).thenReturn(List.of(1L, 2L));

        service.changeRole(7L, Role.ROLE_ADMIN, ACTOR);
        service.changeStatus(7L, UserStatus.LOCKED, ACTOR);

        InOrder order = inOrder(userRepository);
        order.verify(userRepository).lockIdsByRoleAndStatus(Role.ROLE_ADMIN, UserStatus.ACTIVE);
        order.verify(userRepository).findById(7L);
        order.verify(userRepository).save(target);
        order.verify(userRepository).lockIdsByRoleAndStatus(Role.ROLE_ADMIN, UserStatus.ACTIVE);
        order.verify(userRepository).findById(7L);
    }

    @Test
    void escapeLike_escapesBackslashPercentAndUnderscore() {
        assertThat(UserAccountServiceImpl.escapeLike("a%b_c\\d")).isEqualTo("a\\%b\\_c\\\\d");
        assertThat(UserAccountServiceImpl.escapeLike("plain")).isEqualTo("plain");
    }

    @Test
    void changeStatus_lockRevokesTokensAndAudits() {
        User target = user(7L, Role.ROLE_CUSTOMER, UserStatus.ACTIVE);
        when(userRepository.findById(7L)).thenReturn(Optional.of(target));

        AdminUserDTO dto = service.changeStatus(7L, UserStatus.LOCKED, ACTOR);

        assertThat(dto.status()).isEqualTo(UserStatus.LOCKED);
        verify(refreshTokenRepository).revokeAllUserTokens(target);
        verify(auditLogWriter).record(eq(ACTOR), eq("USER_STATUS_CHANGED"), eq("users"), eq("7"),
                contains("ACTIVE->LOCKED"));
    }

    @Test
    void changeStatus_rejectsSuspendedTarget() {
        assertThatThrownBy(() -> service.changeStatus(7L, UserStatus.SUSPENDED, ACTOR))
                .isInstanceOf(BadRequestException.class);
        verifyNoInteractions(refreshTokenRepository, auditLogWriter);
    }

    @Test
    void changeStatus_rejectsLockingLastActiveAdmin() {
        User target = user(7L, Role.ROLE_ADMIN, UserStatus.ACTIVE);
        when(userRepository.findById(7L)).thenReturn(Optional.of(target));
        when(userRepository.lockIdsByRoleAndStatus(Role.ROLE_ADMIN, UserStatus.ACTIVE)).thenReturn(List.of(7L));

        assertThatThrownBy(() -> service.changeStatus(7L, UserStatus.LOCKED, ACTOR))
                .isInstanceOf(ConflictException.class);
        verifyNoInteractions(refreshTokenRepository, auditLogWriter);
    }

    @Test
    void changeStatus_rejectsSelf() {
        assertThatThrownBy(() -> service.changeStatus(ACTOR, UserStatus.LOCKED, ACTOR))
                .isInstanceOf(BadRequestException.class);
        verifyNoInteractions(refreshTokenRepository, auditLogWriter);
    }

    @Test
    void unknownUserThrowsNotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.changeRole(99L, Role.ROLE_STAFF, ACTOR))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.changeStatus(99L, UserStatus.LOCKED, ACTOR))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
