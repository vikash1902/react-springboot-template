package org.nic.ivfrt.suswagatam.util;

import org.nic.ivfrt.suswagatam.security.UserPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;
import java.util.UUID;

public final class SecurityUtil {

    private SecurityUtil() {}

    public static Optional<UserPrincipal> getCurrentPrincipal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof UserPrincipal)) {
            return Optional.empty();
        }
        return Optional.of((UserPrincipal) auth.getPrincipal());
    }

    public static UserPrincipal requireCurrentPrincipal() {
        return getCurrentPrincipal()
                .orElseThrow(() -> new IllegalStateException("No authenticated user in security context"));
    }

    public static UUID getCurrentUserId() {
        return requireCurrentPrincipal().getId();
    }

    public static String getCurrentUsername() {
        return requireCurrentPrincipal().getUsername();
    }

    public static boolean hasRole(String role) {
        return getCurrentPrincipal()
                .map(p -> p.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equals(role)))
                .orElse(false);
    }

    public static boolean isAdmin() {
        return hasRole("ROLE_ADMIN");
    }

    public static boolean isManager() {
        return hasRole("ROLE_MANAGER") || isAdmin();
    }
}
