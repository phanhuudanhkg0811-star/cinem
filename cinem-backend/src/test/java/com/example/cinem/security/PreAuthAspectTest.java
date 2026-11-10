package com.example.cinem.security;

import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.common.exception.UnauthorizedException;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuth;
import com.example.cinem.common.security.aspect.PreAuthAspect;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.reflect.MethodSignature;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.lang.reflect.Method;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PreAuthAspectTest {

    @InjectMocks
    private PreAuthAspect preAuthAspect;

    @Mock
    private ProceedingJoinPoint joinPoint;

    @Mock
    private MethodSignature methodSignature;

    @Mock
    private SecurityContext securityContext;

    static class SampleSecuredService {
        @PreAuth(roles = {Role.ROLE_ADMIN})
        public void adminOnly() {}

        @PreAuth(roles = {Role.ROLE_ADMIN}, allowSelf = true, selfParam = "userId")
        public void selfOrAdmin(Long userId) {}
    }

    @BeforeEach
    void setUp() {
        SecurityContextHolder.setContext(securityContext);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("Should throw UnauthorizedException when anonymous user accesses secured method")
    void shouldThrowUnauthorizedWhenAnonymous() throws NoSuchMethodException {
        Method method = SampleSecuredService.class.getMethod("adminOnly");
        when(joinPoint.getSignature()).thenReturn(methodSignature);
        when(methodSignature.getMethod()).thenReturn(method);
        when(securityContext.getAuthentication()).thenReturn(mock(AnonymousAuthenticationToken.class));

        assertThrows(UnauthorizedException.class, () -> preAuthAspect.enforcePreAuth(joinPoint));
    }

    @Test
    @DisplayName("Should allow access when user has matching role")
    void shouldAllowWhenMatchingRole() throws Throwable {
        Method method = SampleSecuredService.class.getMethod("adminOnly");
        when(joinPoint.getSignature()).thenReturn(methodSignature);
        when(methodSignature.getMethod()).thenReturn(method);

        UserPrincipal adminPrincipal = UserPrincipal.builder()
                .id(1L)
                .email("admin@cinem.vn")
                .role(Role.ROLE_ADMIN)
                .status(UserStatus.ACTIVE)
                .authorities(Collections.singletonList(new SimpleGrantedAuthority(Role.ROLE_ADMIN.name())))
                .build();

        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(adminPrincipal, null, adminPrincipal.getAuthorities());
        when(securityContext.getAuthentication()).thenReturn(auth);
        when(joinPoint.proceed()).thenReturn("success");

        Object result = preAuthAspect.enforcePreAuth(joinPoint);

        assertEquals("success", result);
        verify(joinPoint, times(1)).proceed();
    }

    @Test
    @DisplayName("Should throw ForbiddenException when user role does not match")
    void shouldThrowForbiddenWhenRoleDoesNotMatch() throws NoSuchMethodException {
        Method method = SampleSecuredService.class.getMethod("adminOnly");
        when(joinPoint.getSignature()).thenReturn(methodSignature);
        when(methodSignature.getMethod()).thenReturn(method);

        UserPrincipal customerPrincipal = UserPrincipal.builder()
                .id(2L)
                .email("customer@cinem.vn")
                .role(Role.ROLE_CUSTOMER)
                .status(UserStatus.ACTIVE)
                .authorities(Collections.singletonList(new SimpleGrantedAuthority(Role.ROLE_CUSTOMER.name())))
                .build();

        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(customerPrincipal, null, customerPrincipal.getAuthorities());
        when(securityContext.getAuthentication()).thenReturn(auth);

        assertThrows(ForbiddenException.class, () -> preAuthAspect.enforcePreAuth(joinPoint));
    }

    @Test
    @DisplayName("Should allow customer to access when allowSelf=true and userId matches")
    void shouldAllowWhenSelfOwnershipMatches() throws Throwable {
        Method method = SampleSecuredService.class.getMethod("selfOrAdmin", Long.class);
        when(joinPoint.getSignature()).thenReturn(methodSignature);
        when(methodSignature.getMethod()).thenReturn(method);
        when(methodSignature.getParameterNames()).thenReturn(new String[]{"userId"});
        when(joinPoint.getArgs()).thenReturn(new Object[]{10L}); // Resource belongs to user ID 10

        UserPrincipal customerPrincipal = UserPrincipal.builder()
                .id(10L) // Authenticated user ID is 10
                .email("customer10@cinem.vn")
                .role(Role.ROLE_CUSTOMER)
                .status(UserStatus.ACTIVE)
                .authorities(Collections.singletonList(new SimpleGrantedAuthority(Role.ROLE_CUSTOMER.name())))
                .build();

        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(customerPrincipal, null, customerPrincipal.getAuthorities());
        when(securityContext.getAuthentication()).thenReturn(auth);
        when(joinPoint.proceed()).thenReturn("self-success");

        Object result = preAuthAspect.enforcePreAuth(joinPoint);

        assertEquals("self-success", result);
        verify(joinPoint, times(1)).proceed();
    }
}

