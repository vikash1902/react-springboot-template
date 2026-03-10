package org.nic.ivfrt.suswagatam.security;

import org.nic.ivfrt.suswagatam.dto.response.Responses.UserResponse;
import org.nic.ivfrt.suswagatam.entity.User;
import org.nic.ivfrt.suswagatam.mapper.UserMapper;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.UUID;

public class UserPrincipal implements UserDetails {

    @Getter
    private final User user;

    private final UserMapper userMapper;

    public UserPrincipal(User user) {
        this.user       = user;
        this.userMapper = null; // lazy — use getUserResponse(mapper) if needed
    }

    public UserPrincipal(User user, UserMapper userMapper) {
        this.user       = user;
        this.userMapper = userMapper;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return user.getRoles().stream()
                .map(role -> new SimpleGrantedAuthority(role.getName()))
                .toList();
    }

    @Override public String getPassword() { return user.getPasswordHash(); }
    @Override public String getUsername() { return user.getEmail(); }

    @Override public boolean isAccountNonExpired()     { return true; }
    @Override public boolean isAccountNonLocked()      { return !user.isLocked(); }
    @Override public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() {
        return switch (user.getStatus()) {
            case ACTIVE -> true;
            default     -> false;
        };
    }

    public UUID getId() { return user.getId(); }

    /** Returns a UserResponse DTO via the injected mapper, or null if mapper not provided. */
    public UserResponse getUserResponse() {
        return userMapper != null ? userMapper.toResponse(user) : null;
    }
}
