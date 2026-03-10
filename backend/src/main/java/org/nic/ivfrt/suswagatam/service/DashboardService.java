package org.nic.ivfrt.suswagatam.service;

import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import org.nic.ivfrt.suswagatam.entity.UserStatus;
import org.nic.ivfrt.suswagatam.repository.*;
import lombok.RequiredArgsConstructor;
import org.nic.ivfrt.suswagatam.repository.AuditLogRepository;
import org.nic.ivfrt.suswagatam.repository.UserRepository;
import org.nic.ivfrt.suswagatam.repository.UserSessionRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final UserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final AuditLogRepository auditLogRepository;

    @Transactional(readOnly = true)
    @Cacheable("dashboard")
    public DashboardResponse getDashboard() {
        long total    = userRepository.count();
        long active   = userRepository.countByStatus(UserStatus.ACTIVE);
        long mfaCount = userRepository.countMfaEnabled();
        long sessions = sessionRepository.countActiveSessions();

        Instant dayAgo = Instant.now().minus(Duration.ofDays(1));
        long newToday     = userRepository.countCreatedSince(dayAgo);
        long failedLogins = auditLogRepository.countFailedSince(dayAgo);
        long mfaPct       = total > 0 ? Math.round((double) mfaCount / total * 100) : 0;

        int score = calculateSecurityScore(mfaPct, failedLogins, total);

        return new DashboardResponse(
                total, active, newToday, mfaPct,
                sessions, failedLogins, score,
                buildUserGrowth(),
                buildLoginActivityFromAudit(),
                buildRoleDistribution()
        );
    }

    private int calculateSecurityScore(long mfaPct, long failedLogins, long total) {
        int score = 100;
        if (mfaPct < 50)  score -= 15;
        if (mfaPct < 25)  score -= 10;
        if (failedLogins > 20) score -= 15;
        else if (failedLogins > 10) score -= 8;
        if (total > 0 && mfaPct == 0) score -= 5;
        return Math.max(0, Math.min(100, score));
    }

    /**
     * Build user growth by querying actual registration counts per day for last 30 days.
     */
    private List<UserGrowthPoint> buildUserGrowth() {
        List<UserGrowthPoint> points = new ArrayList<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        Instant now = Instant.now();

        // Query total count at each day boundary (cumulative)
        long runningTotal = 0;
        for (int i = 29; i >= 0; i--) {
            Instant dayEnd = now.minus(Duration.ofDays(i));
            long count = userRepository.countCreatedBefore(dayEnd);
            if (count > runningTotal) runningTotal = count;  // ensure monotonic
            String label = LocalDate.ofInstant(dayEnd, ZoneOffset.UTC).format(fmt);
            points.add(new UserGrowthPoint(label, count));
        }
        return points;
    }

    /**
     * Build 24h login activity from audit log (no random data).
     */
    private List<LoginActivityPoint> buildLoginActivityFromAudit() {
        List<LoginActivityPoint> points = new ArrayList<>();
        Instant dayAgo = Instant.now().minus(Duration.ofDays(1));

        // Get all audit events from the last 24h grouped by hour
        List<Object[]> loginCounts  = auditLogRepository.countLoginsByHourSince(dayAgo, "USER_LOGIN");
        List<Object[]> failureCounts = auditLogRepository.countLoginsByHourSince(dayAgo, "LOGIN_FAILED");

        Map<Integer, Long> loginMap   = toHourMap(loginCounts);
        Map<Integer, Long> failureMap = toHourMap(failureCounts);

        for (int h = 0; h < 24; h++) {
            points.add(new LoginActivityPoint(
                    String.format("%02d:00", h),
                    loginMap.getOrDefault(h, 0L),
                    failureMap.getOrDefault(h, 0L)
            ));
        }
        return points;
    }

    private Map<Integer, Long> toHourMap(List<Object[]> rows) {
        Map<Integer, Long> map = new HashMap<>();
        for (Object[] row : rows) {
            if (row[0] != null && row[1] != null) {
                map.put(((Number) row[0]).intValue(), ((Number) row[1]).longValue());
            }
        }
        return map;
    }

    private List<RoleDistributionItem> buildRoleDistribution() {
        long adminCount   = userRepository.countByRoleName("ROLE_ADMIN");
        long managerCount = userRepository.countByRoleName("ROLE_MANAGER");
        long userCount    = userRepository.countByRoleName("ROLE_USER");
        return List.of(
                new RoleDistributionItem("Users",    userCount,    "#10b981"),
                new RoleDistributionItem("Managers", managerCount, "#60a5fa"),
                new RoleDistributionItem("Admins",   adminCount,   "#a78bfa")
        );
    }
}
