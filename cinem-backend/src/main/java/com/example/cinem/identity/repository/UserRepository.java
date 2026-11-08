package com.example.cinem.identity.repository;

import com.example.cinem.identity.entity.AuthProvider;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.entity.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByAuthProviderAndProviderId(AuthProvider authProvider, String providerId);

    long countByRoleAndStatus(Role role, UserStatus status);
}
