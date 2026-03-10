package org.nic.ivfrt.suswagatam.repository;

import org.nic.ivfrt.suswagatam.entity.UserAllowedIp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserAllowedIpRepository extends JpaRepository<UserAllowedIp, UUID> {

    /**
     * Find all active allowed IPs for a user.
     */
    @Query("SELECT ip FROM UserAllowedIp ip WHERE ip.user.id = :userId AND ip.active = true ORDER BY ip.createdAt DESC")
    List<UserAllowedIp> findAllActiveByUserId(UUID userId);

    /**
     * Check if a specific IP address is whitelisted for a user.
     * Returns empty if IP is not whitelisted or is inactive.
     */
    @Query("SELECT ip FROM UserAllowedIp ip WHERE ip.user.id = :userId AND ip.ipAddress = :ipAddress AND ip.active = true")
    Optional<UserAllowedIp> findByUserIdAndIpAddress(UUID userId, String ipAddress);

    /**
     * Count active IPs for a user (used to enforce max 5 IPs limit).
     */
    @Query("SELECT COUNT(ip) FROM UserAllowedIp ip WHERE ip.user.id = :userId AND ip.active = true")
    long countActiveByUserId(UUID userId);

    /**
     * Find all IPs (including inactive) for a user.
     * Useful for admin management views.
     */
    @Query("SELECT ip FROM UserAllowedIp ip WHERE ip.user.id = :userId ORDER BY ip.active DESC, ip.createdAt DESC")
    List<UserAllowedIp> findAllByUserId(UUID userId);
}
