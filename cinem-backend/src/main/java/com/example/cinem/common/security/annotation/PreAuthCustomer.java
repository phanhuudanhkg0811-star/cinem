package com.example.cinem.common.security.annotation;

import com.example.cinem.identity.entity.Role;

import java.lang.annotation.*;

@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Documented
@PreAuth(roles = {Role.ROLE_ADMIN, Role.ROLE_STAFF, Role.ROLE_CUSTOMER})
public @interface PreAuthCustomer {
}

