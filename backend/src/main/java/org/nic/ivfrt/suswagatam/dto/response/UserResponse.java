package org.nic.ivfrt.suswagatam.dto.response;
import lombok.Builder;
import lombok.Data;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;

@Data @Builder
public class UserResponse {
    private UUID id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String phone;
    private String status;
    private boolean emailVerified;
    private boolean mfaEnabled;
    private Set<String> roles;
    private Instant lastLoginAt;
    private String lastLoginIp;
    private int failedAttempts;
    private String timezone;
    private boolean mustChangePassword;
    private Instant createdAt;
    private Instant updatedAt;
    private String createdBy;
}
