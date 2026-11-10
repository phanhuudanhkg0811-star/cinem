package com.example.cinem.common.security.annotation;

import com.example.cinem.identity.entity.Role;

import java.lang.annotation.*;

/**
 * Custom Authorization Annotation for Cinem System.
 * Supports RBAC role checking, account status enforcement, and self-ownership verification.
 */
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Inherited
@Documented
public @interface PreAuth {

    /**
     * Allowed roles. Empty array means any authenticated user.
     */
    Role[] roles() default {};

    /**
     * Enforce user account status must be ACTIVE.
     */
    boolean requireActive() default true;

    /**
     * Allow access if the authenticated user is the resource owner (self access).
     */
    boolean allowSelf() default false;

    /**
     * Parameter name in the method representing resource owner ID (e.g., "id" or "userId").
     */
    String selfParam() default "id";
}

