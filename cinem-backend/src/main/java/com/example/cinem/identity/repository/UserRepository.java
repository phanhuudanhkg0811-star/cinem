package com.example.cinem.identity.repository;

import com.example.cinem.identity.entity.AuthProvider;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.User;
import com.example.cinem.identity.entity.UserStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByAuthProviderAndProviderId(AuthProvider authProvider, String providerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u.id from User u where u.role = :role and u.status = :status")
    List<Long> lockIdsByRoleAndStatus(@Param("role") Role role, @Param("status") UserStatus status);
}
