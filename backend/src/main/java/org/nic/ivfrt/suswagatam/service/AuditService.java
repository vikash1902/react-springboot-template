package org.nic.ivfrt.suswagatam.service;

import org.nic.ivfrt.suswagatam.entity.AuditLog;
import org.nic.ivfrt.suswagatam.entity.AuditSeverity;
import org.nic.ivfrt.suswagatam.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    // ── Event type constants ───────────────────────────────────────────────────
    public static final String USER_LOGIN        = "USER_LOGIN";
    public static final String USER_LOGOUT       = "USER_LOGOUT";
    public static final String TOKEN_REFRESH     = "TOKEN_REFRESH";
    public static final String USER_CREATED      = "USER_CREATED";
    public static final String USER_UPDATED      = "USER_UPDATED";
    public static final String USER_DELETED      = "USER_DELETED";
    public static final String PASSWORD_CHANGED  = "PASSWORD_CHANGED";
    public static final String PASSWORD_RESET    = "PASSWORD_RESET";
    public static final String ROLE_ASSIGNED     = "ROLE_ASSIGNED";
    public static final String MFA_ENABLED       = "MFA_ENABLED";
    public static final String MFA_DISABLED      = "MFA_DISABLED";
    public static final String SESSION_REVOKED   = "SESSION_REVOKED";
    public static final String LOGIN_FAILED      = "LOGIN_FAILED";
    public static final String USER_DEACTIVATED  = "USER_DEACTIVATED";
    public static final String USER_REACTIVATED  = "USER_REACTIVATED";
    public static final String EMAIL_VERIFIED    = "EMAIL_VERIFIED";

    @Async("taskExecutor")
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(String eventType,
                    String entityType,
                    String entityId,
                    UUID actorId,
                    String actorUsername,
                    String actorIp,
                    boolean success,
                    String failureReason,
                    Map<String, Object> metadata,
                    AuditSeverity severity) {
        try {
            AuditLog entry = AuditLog.builder()
                    .eventType(eventType)
                    .entityType(entityType)
                    .entityId(entityId)
                    .actorId(actorId)
                    .actorUsername(actorUsername)
                    .actorIp(actorIp)
                    .success(success)
                    .failureReason(failureReason)
                    .metadata(metadata)
                    .severity(severity)
                    .build();
            auditLogRepository.save(entry);
        } catch (Exception e) {
            log.error("Failed to write audit log for event {}: {}", eventType, e.getMessage(), e);
        }
    }

    // ── Convenience overloads ─────────────────────────────────────────────────

    public void logSuccess(String eventType, String entityType, String entityId,
                           UUID actorId, String actorUsername, String actorIp) {
        log(eventType, entityType, entityId, actorId, actorUsername, actorIp,
                true, null, null, AuditSeverity.INFO);
    }

    public void logSuccess(String eventType, String entityType, String entityId,
                           UUID actorId, String actorUsername, String actorIp,
                           Map<String, Object> metadata) {
        log(eventType, entityType, entityId, actorId, actorUsername, actorIp,
                true, null, metadata, AuditSeverity.INFO);
    }

    public void logFailure(String eventType, String entityType, String entityId,
                           UUID actorId, String actorUsername, String actorIp,
                           String reason, AuditSeverity severity) {
        log(eventType, entityType, entityId, actorId, actorUsername, actorIp,
                false, reason, null, severity);
    }
}
