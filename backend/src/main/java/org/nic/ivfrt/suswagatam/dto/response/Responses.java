package org.nic.ivfrt.suswagatam.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.nic.ivfrt.suswagatam.entity.AuditSeverity;
import org.nic.ivfrt.suswagatam.entity.UserStatus;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public final class Responses {

    // ── Auth ──────────────────────────────────────────────────────────────────

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AuthResponse(
            boolean mfaRequired,
            String  mfaToken,       // short-lived token for MFA step
            String  accessToken,
            String  refreshToken,
            long    expiresIn,      // seconds
            UserResponse user
    ) {}

    // ── User ──────────────────────────────────────────────────────────────────

    public record UserResponse(
            UUID        id,
            String      username,
            String      email,
            String      firstName,
            String      lastName,
            String      phone,
            UserStatus  status,
            boolean     emailVerified,
            boolean     mfaEnabled,
            Set<String> roles,
            Instant     lastLoginAt,
            String      lastLoginIp,
            int         failedAttempts,
            Instant     createdAt,
            Instant     updatedAt,
            String      timezone,
            boolean     mustChangePassword
    ) {}

    // ── Session ───────────────────────────────────────────────────────────────

    public record SessionResponse(
            UUID    id,
            UUID    userId,
            String  deviceName,
            String  deviceType,
            String  browser,
            String  os,
            String  ipAddress,
            String  country,
            String  city,
            boolean isCurrent,
            boolean isTrusted,
            Instant lastActivityAt,
            Instant expiresAt,
            Instant createdAt
    ) {}

    // ── Allowed IPs (IP Whitelist) ────────────────────────────────────────────

    public record AllowedIpResponse(
            UUID     id,
            String   ipAddress,
            String   description,
            boolean  isActive,
            Instant  createdAt,
            Instant  lastUsedAt
    ) {}

    // ── Audit ─────────────────────────────────────────────────────────────────

    public record AuditLogResponse(
            UUID              id,
            String            eventType,
            String            entityType,
            String            entityId,
            UUID              actorId,
            String            actorUsername,
            String            actorIp,
            boolean           success,
            String            failureReason,
            Map<String,Object> metadata,
            AuditSeverity     severity,
            Instant           createdAt
    ) {}

    // ── Dashboard ─────────────────────────────────────────────────────────────

    public record DashboardResponse(
            long                      totalUsers,
            long                      activeUsers,
            long                      newUsersToday,
            long                      mfaAdoption,
            long                      activeSessions,
            long                      failedLogins,
            int                       securityScore,
            List<UserGrowthPoint>     userGrowth,
            List<LoginActivityPoint>  loginActivity,
            List<RoleDistributionItem> roleDistribution
    ) {}

    public record UserGrowthPoint(String date, long users) {}

    public record LoginActivityPoint(String hour, long logins, long failures) {}

    public record RoleDistributionItem(String name, long value, String color) {}

    // ── Page ─────────────────────────────────────────────────────────────────

    public record PageResponse<T>(
            List<T> content,
            long    totalElements,
            int     totalPages,
            int     page,
            int     size
    ) {}

    // ── Generic ──────────────────────────────────────────────────────────────

    public record MessageResponse(String message) {}

    public record MfaSetupResponse(String secret, String qrCodeUrl, List<String> backupCodes) {}

    public record TemporaryPasswordResponse(String password) {}

    // ── System Health & Metrics ─────────────────────────────────────────────

    public record HealthStatusResponse(
            String status,
            Map<String, Object> components
    ) {}

    public record SystemMetricsResponse(
            long    uptimeSeconds,
            long    cpuTimeSeconds,
            long    heapUsedMb,
            long    heapMaxMb,
            long    nonHeapUsedMb,
            double  heapUsagePercent,
            int     threadCount,
            int     peakThreadCount,
            int     availableProcessors,
            String  javaVersion,
            String  osName,
            String  osVersion
    ) {}
}
