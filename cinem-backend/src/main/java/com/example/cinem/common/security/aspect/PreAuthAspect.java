package com.example.cinem.common.security.aspect;

import com.example.cinem.common.exception.ForbiddenException;
import com.example.cinem.common.exception.UnauthorizedException;
import com.example.cinem.common.security.UserPrincipal;
import com.example.cinem.common.security.annotation.PreAuth;
import com.example.cinem.identity.entity.Role;
import com.example.cinem.identity.entity.UserStatus;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.lang.reflect.Method;
import java.util.Arrays;

@Slf4j
@Aspect
@Component
public class PreAuthAspect {

    @Around("@annotation(com.example.cinem.common.security.annotation.PreAuth) || " +
            "@annotation(com.example.cinem.common.security.annotation.PreAuthAdmin) || " +
            "@annotation(com.example.cinem.common.security.annotation.PreAuthStaff) || " +
            "@annotation(com.example.cinem.common.security.annotation.PreAuthCustomer) || " +
            "@within(com.example.cinem.common.security.annotation.PreAuth) || " +
            "@within(com.example.cinem.common.security.annotation.PreAuthAdmin) || " +
            "@within(com.example.cinem.common.security.annotation.PreAuthStaff) || " +
            "@within(com.example.cinem.common.security.annotation.PreAuthCustomer)")
    public Object enforcePreAuth(ProceedingJoinPoint joinPoint) throws Throwable {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();

        PreAuth preAuth = AnnotatedElementUtils.findMergedAnnotation(method, PreAuth.class);
        if (preAuth == null) {
            preAuth = AnnotatedElementUtils.findMergedAnnotation(joinPoint.getTarget().getClass(), PreAuth.class);
        }

        if (preAuth == null) {
            return joinPoint.proceed();
        }

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated() || authentication instanceof AnonymousAuthenticationToken) {
            throw new UnauthorizedException("Vui lòng đăng nhập để thực hiện hành động này.");
        }

        Object principalObj = authentication.getPrincipal();
        if (!(principalObj instanceof UserPrincipal principal)) {
            throw new UnauthorizedException("Phiên đăng nhập không hợp lệ.");
        }

        // 1. Check account active status
        if (preAuth.requireActive() && principal.getStatus() != UserStatus.ACTIVE) {
            throw new ForbiddenException("Tài khoản của bạn đã bị khóa hoặc tạm dừng (" + principal.getStatus() + ").");
        }

        // 2. Check Role permissions
        Role[] requiredRoles = preAuth.roles();
        if (requiredRoles.length > 0) {
            boolean hasRequiredRole = Arrays.asList(requiredRoles).contains(principal.getRole());

            if (!hasRequiredRole) {
                // 3. Check Self Ownership if permitted
                if (preAuth.allowSelf() && isResourceOwner(joinPoint, signature, preAuth.selfParam(), principal.getId())) {
                    log.debug("User {} granted self-access to {}", principal.getId(), method.getName());
                } else {
                    log.warn("Access denied for user {} with role {} on {}", principal.getId(), principal.getRole(), method.getName());
                    throw new ForbiddenException("Bạn không có quyền thực hiện hành động này.");
                }
            }
        }

        return joinPoint.proceed();
    }

    private boolean isResourceOwner(ProceedingJoinPoint joinPoint, MethodSignature signature, String selfParamName, Long authenticatedUserId) {
        String[] parameterNames = signature.getParameterNames();
        Object[] args = joinPoint.getArgs();

        if (parameterNames == null || parameterNames.length == 0) {
            return false;
        }

        for (int i = 0; i < parameterNames.length; i++) {
            if (parameterNames[i].equalsIgnoreCase(selfParamName)) {
                Object argValue = args[i];
                if (argValue instanceof Long resourceUserId) {
                    return resourceUserId.equals(authenticatedUserId);
                } else if (argValue instanceof String resourceUserIdStr) {
                    try {
                        return Long.parseLong(resourceUserIdStr) == authenticatedUserId;
                    } catch (NumberFormatException ignored) {
                        return false;
                    }
                }
            }
        }

        return false;
    }
}

