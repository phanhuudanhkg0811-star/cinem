package com.example.cinem.identity.entity;

public enum Role {
    ROLE_CUSTOMER,
    ROLE_STAFF,
    ROLE_ADMIN;

    public String getAuthority() {
        return name();
    }
}

