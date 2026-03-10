package org.nic.ivfrt.suswagatam.dto.response;
import lombok.Builder;
import lombok.Data;
import java.time.Instant;
import java.util.UUID;

@Data @Builder
public class AuditLogResponse {
    private UUID id;
    private String eventType;
    private String entityType;
    private String entityId;
    private UUID actorId;
    private String actorUsername;
    private String actorIp;
    private boolean success;
    private String failureReason;
    private String severity;
    private Instant createdAt;
}
