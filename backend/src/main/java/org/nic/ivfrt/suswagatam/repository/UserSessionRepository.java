package org.nic.ivfrt.suswagatam.repository;

import org.nic.ivfrt.suswagatam.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserSessionRepository extends JpaRepository<UserSession, UUID> {

    @Query("""
            SELECT s FROM UserSession s
            WHERE s.user.id = :userId
              AND s.revoked = false
              AND s.expiresAt > :now
            ORDER BY s.lastActivityAt DESC
            """)
    List<UserSession> findActiveByUserId(@Param("userId") UUID userId, @Param("now") Instant now);

    @Query("""
            SELECT s FROM UserSession s
            WHERE s.user.id = :userId
              AND s.ipAddress = :ip
              AND s.revoked = false
              AND s.expiresAt > :now
            ORDER BY s.lastActivityAt DESC
            LIMIT 1
            """)
    Optional<UserSession> findActiveByUserIdAndIp(
            @Param("userId") UUID userId,
            @Param("ip")     String ip,
            @Param("now")    Instant now);

    @Modifying
    @Query("DELETE FROM UserSession s WHERE s.user.id = :userId")
    int deleteByUserId(@Param("userId") UUID userId);

    @Query("SELECT COUNT(s) FROM UserSession s WHERE s.revoked = false AND s.expiresAt > CURRENT_TIMESTAMP")
    long countActiveSessions();

    @Modifying
    @Query("DELETE FROM UserSession s WHERE s.expiresAt < :before OR s.revoked = true")
    int deleteExpiredBefore(@Param("before") Instant before);
}
