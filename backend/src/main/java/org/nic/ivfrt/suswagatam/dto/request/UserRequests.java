package org.nic.ivfrt.suswagatam.dto.request;

import jakarta.validation.constraints.*;
import java.util.Set;

public final class UserRequests {

    public record CreateUserRequest(
            @NotBlank @Size(min = 3, max = 50)
            @Pattern(regexp = "^[a-z0-9._-]+$", message = "Lowercase letters, numbers, dots, hyphens only")
            String username,

            @NotBlank @Email @Size(max = 255)
            String email,

            @NotBlank
            @Size(min = 12, message = "Password must be at least 12 characters")
            @Pattern(
                regexp = "^(?=.*[A-Z])(?=.*\\d)(?=.*[^a-zA-Z0-9]).*$",
                message = "Password must include uppercase, number, and special character"
            )
            String password,

            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
            @Size(max = 30)            String phone,

            @NotNull @Size(min = 1, message = "At least one role is required")
            Set<String> roles,

            boolean mustChangePassword
    ) {}

    public record UpdateUserRequest(
            @Size(max = 100) String firstName,
            @Size(max = 100) String lastName,
            @Size(max = 30)  String phone,
            @Size(max = 50)  String timezone
    ) {}

    public record SetStatusRequest(
            @NotBlank String status
    ) {}

    public record AssignRolesRequest(
            @NotNull @Size(min = 1) Set<String> roles
    ) {}

    /** Requires current password for self-service MFA disable */
    public record ConfirmMfaRequest(
            @NotBlank(message = "Verification code is required")
            @Size(min = 6, max = 6, message = "Code must be exactly 6 digits")
            @Pattern(regexp = "^\\d{6}$", message = "Code must contain only digits")
            String code
    ) {}

    public record DisableMfaRequest(
            String currentPassword
    ) {}

    /** Add an IP address to user's whitelist (admin only, max 5 IPs per user) */
    public record AddAllowedIpRequest(
            @NotBlank(message = "IP address is required")
            @Size(min = 7, max = 45, message = "Invalid IP address format")
            String ipAddress,

            @Size(max = 255) String description
    ) {}

    /** Update an allowed IP (e.g., enable/disable or description change) */
    public record UpdateAllowedIpRequest(
            @Size(max = 255) String description,
            Boolean isActive
    ) {}

    /** Remove an IP from user's whitelist */
    public record RemoveAllowedIpRequest(
            @NotNull String ipAddress
    ) {}
}
