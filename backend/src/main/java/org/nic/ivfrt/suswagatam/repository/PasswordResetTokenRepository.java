package org.nic.ivfrt.suswagatam.repository;

import org.nic.ivfrt.suswagatam.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    /** Find a non-used, non-expired reset token by its SHA-256 hash. */
    @Query("""
            SELECT t FROM PasswordResetToken t
            WHERE t.tokenHash = :hash
              AND t.used = false
              AND t.expiresAt > :now
            """)
    Optional<PasswordResetToken> findValidByHash(
            @Param("hash") String hash,
            @Param("now")  Instant now);

    @Modifying
    @Query("DELETE FROM PasswordResetToken t WHERE t.user.id = :userId")
    int deleteByUserId(@Param("userId") UUID userId);

    @Modifying
    @Query("DELETE FROM PasswordResetToken t WHERE t.expiresAt < :before OR t.used = true")
    int deleteExpiredAndUsed(@Param("before") Instant before);
}
