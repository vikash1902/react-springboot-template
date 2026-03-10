package org.nic.ivfrt.suswagatam.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

/**
 * Represents an IP address whitelisted for a specific user.
 * Each user can have up to 5 allowed IP addresses.
 * IPs can only be managed by the system administrator.
 *
 * Security considerations:
 * - Supports IPv4 (32-bit) and IPv6 (128-bit) addresses
 * - Primary key uses UUID for scalability
 * - Created timestamp tracked for audit purposes
 * - Composite unique constraint on (user_id, ip_address) prevents duplicates
 * - Indexed on user_id for fast queries during login
 */
@Entity
@Table(name = "user_allowed_ips", indexes = {
        @Index(name = "idx_allowed_ips_user_id", columnList = "user_id"),
        @Index(name = "idx_allowed_ips_user_ip", columnList = "user_id, ip_address", unique = true)
})
@EntityListeners(AuditingEntityListener.class)
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(of = "id")
@ToString(exclude = "user")
public class UserAllowedIp {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, foreignKey = @ForeignKey(name = "fk_allowed_ips_user"))
    private User user;

    /**
     * IPv4 (dotted decimal) or IPv6 (colon-separated hex) address.
     * Examples: "192.168.1.1", "2001:db8::1"
     */
    @Column(name = "ip_address", nullable = false, length = 45)
    private String ipAddress;

    /**
     * Optional descriptive label for the IP (e.g., "Office Network", "Home WiFi").
     * Helps users identify which IP is which.
     */
    @Column(name = "description", length = 255)
    private String description;

    /**
     * Whether this IP is currently active/enabled.
     * Allows soft-disabling without deletion.
     */
    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean active = true;

    /**
     * Timestamp when the IP was whitelisted.
     * Used for audit trail and determining oldest/newest entries.
     */
    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /**
     * Timestamp when the IP was last used for a successful login.
     * Useful for activity tracking and identifying unused IPs.
     */
    @Column(name = "last_used_at")
    private Instant lastUsedAt;
}
