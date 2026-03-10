package org.nic.ivfrt.suswagatam.repository;

import org.nic.ivfrt.suswagatam.entity.User;
import org.nic.ivfrt.suswagatam.entity.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);
    Optional<User> findByUsername(String username);
    Optional<User> findByEmailOrUsername(String email, String username);
    Optional<User> findByEmailVerificationToken(String token);

    boolean existsByEmail(String email);
    boolean existsByUsername(String username);

    @Query("""
            SELECT u FROM User u
            WHERE (:search IS NULL OR :search = '' OR
                   LOWER(u.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.lastName)  LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.email)     LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.username)  LIKE LOWER(CONCAT('%', :search, '%')))
            AND   (:status IS NULL OR u.status = :status)
            """)
    Page<User> findAllWithFilters(
            @Param("search") String search,
            @Param("status") UserStatus status,
            Pageable pageable);

    @Query("SELECT COUNT(u) FROM User u WHERE u.status = :status")
    long countByStatus(@Param("status") UserStatus status);

    @Query("SELECT COUNT(u) FROM User u WHERE u.createdAt >= :since")
    long countCreatedSince(@Param("since") Instant since);

    /** Count users registered before a specific point in time (for cumulative growth chart). */
    @Query("SELECT COUNT(u) FROM User u WHERE u.createdAt < :before")
    long countCreatedBefore(@Param("before") Instant before);

    @Query("SELECT COUNT(u) FROM User u WHERE u.mfaEnabled = true")
    long countMfaEnabled();

    @Modifying
    @Query("""
            UPDATE User u SET
              u.lastLoginAt    = :at,
              u.lastLoginIp    = :ip,
              u.failedAttempts = 0,
              u.lockedUntil    = NULL
            WHERE u.id = :id
            """)
    void recordSuccessfulLogin(@Param("id") UUID id, @Param("at") Instant at, @Param("ip") String ip);

    @Query("SELECT COUNT(DISTINCT u) FROM User u JOIN u.roles r WHERE r.name = :roleName")
    long countByRoleName(@Param("roleName") String roleName);
}
