package org.nic.ivfrt.suswagatam.dto.response;
import lombok.Builder;
import lombok.Data;
import java.time.Instant;
import java.util.UUID;

@Data @Builder
public class SessionResponse {
    private UUID id;
    private UUID userId;
    private String deviceName;
    private String deviceType;
    private String browser;
    private String os;
    private String ipAddress;
    private String country;
    private String city;
    private boolean isCurrent;
    private boolean isTrusted;
    private Instant lastActivityAt;
    private Instant expiresAt;
    private Instant createdAt;
}
