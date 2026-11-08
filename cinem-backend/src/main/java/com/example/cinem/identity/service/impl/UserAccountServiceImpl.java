package com.example.cinem.identity.service.impl;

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
import com.example.cinem.identity.service.UserAccountService;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class UserAccountServiceImpl implements UserAccountService {

    private static final String SELF_MESSAGE =
            "Bạn không thể thay đổi quyền hoặc trạng thái tài khoản của chính mình.";
    private static final String LAST_ADMIN_MESSAGE =
            "Không thể hạ quyền hoặc khóa quản trị viên đang hoạt động cuối cùng.";

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuditLogWriter auditLogWriter;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<AdminUserDTO> listUsers(Role role, UserStatus status, String keyword, int page, int limit) {
        int safePage = Math.max(page, 1);
        int safeLimit = Math.min(Math.max(limit, 1), 100);
        Pageable pageable = PageRequest.of(safePage - 1, safeLimit, Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Page<User> result = userRepository.findAll(buildSpec(role, status, keyword), pageable);
        List<AdminUserDTO> items = result.getContent().stream().map(this::toDto).toList();
        return PageResponse.of(items, result);
    }

    @Override
    @Transactional
    public AdminUserDTO changeRole(Long targetId, Role role, Long actorId) {
        rejectSelf(targetId, actorId);
        List<Long> activeAdminIds = lockActiveAdminIds();
        User target = findUser(targetId);
        Role old = target.getRole();
        if (old == role) {
            return toDto(target);
        }
        if (isActiveAdmin(target)) {
            ensureNotLastActiveAdmin(activeAdminIds);
        }
        target.setRole(role);
        userRepository.save(target);
        refreshTokenRepository.revokeAllUserTokens(target);
        auditLogWriter.record(actorId, "USER_ROLE_CHANGED", "users", String.valueOf(targetId),
                "role " + old + "->" + role);
        return toDto(target);
    }

    @Override
    @Transactional
    public AdminUserDTO changeStatus(Long targetId, UserStatus status, Long actorId) {
        if (status != UserStatus.ACTIVE && status != UserStatus.LOCKED) {
            throw new BadRequestException("Chỉ có thể chuyển trạng thái sang ACTIVE hoặc LOCKED.");
        }
        rejectSelf(targetId, actorId);
        List<Long> activeAdminIds = lockActiveAdminIds();
        User target = findUser(targetId);
        UserStatus old = target.getStatus();
        if (old == status) {
            return toDto(target);
        }
        if (status == UserStatus.LOCKED && isActiveAdmin(target)) {
            ensureNotLastActiveAdmin(activeAdminIds);
        }
        target.setStatus(status);
        userRepository.save(target);
        refreshTokenRepository.revokeAllUserTokens(target);
        auditLogWriter.record(actorId, "USER_STATUS_CHANGED", "users", String.valueOf(targetId),
                "status " + old + "->" + status);
        return toDto(target);
    }

    private void rejectSelf(Long targetId, Long actorId) {
        if (targetId != null && targetId.equals(actorId)) {
            throw new BadRequestException(SELF_MESSAGE);
        }
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));
    }

    private boolean isActiveAdmin(User user) {
        return user.getRole() == Role.ROLE_ADMIN && user.getStatus() == UserStatus.ACTIVE;
    }

    /** Locks all active admin rows so concurrent admin mutations are serialized. */
    private List<Long> lockActiveAdminIds() {
        return userRepository.lockIdsByRoleAndStatus(Role.ROLE_ADMIN, UserStatus.ACTIVE);
    }

    private void ensureNotLastActiveAdmin(List<Long> lockedActiveAdminIds) {
        if (lockedActiveAdminIds.size() <= 1) {
            throw new ConflictException(LAST_ADMIN_MESSAGE);
        }
    }

    private Specification<User> buildSpec(Role role, UserStatus status, String keyword) {
        String kw = keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (role != null) {
                predicates.add(cb.equal(root.get("role"), role));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (!kw.isEmpty()) {
                String like = "%" + escapeLike(kw) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("email")), like, '\\'),
                        cb.like(cb.lower(root.get("fullName")), like, '\\'),
                        cb.like(cb.lower(root.get("phoneNumber")), like, '\\')));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    public static String escapeLike(String raw) {
        return raw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private AdminUserDTO toDto(User u) {
        return new AdminUserDTO(u.getId(), u.getEmail(), u.getFullName(), u.getPhoneNumber(),
                u.getRole(), u.getStatus(), u.getAuthProvider(), u.getCreatedAt());
    }
}
