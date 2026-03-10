package org.nic.ivfrt.suswagatam.service;

import org.nic.ivfrt.suswagatam.config.AppProperties;
import org.nic.ivfrt.suswagatam.dto.request.UserRequests.*;
import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import org.nic.ivfrt.suswagatam.entity.*;
import org.nic.ivfrt.suswagatam.exception.*;
import org.nic.ivfrt.suswagatam.entity.Role;
import org.nic.ivfrt.suswagatam.entity.User;
import org.nic.ivfrt.suswagatam.entity.UserStatus;
import org.nic.ivfrt.suswagatam.exception.BusinessException;
import org.nic.ivfrt.suswagatam.exception.DuplicateResourceException;
import org.nic.ivfrt.suswagatam.exception.ResourceNotFoundException;
import org.nic.ivfrt.suswagatam.mapper.UserMapper;
import org.nic.ivfrt.suswagatam.repository.*;
import org.nic.ivfrt.suswagatam.repository.RefreshTokenRepository;
import org.nic.ivfrt.suswagatam.repository.RoleRepository;
import org.nic.ivfrt.suswagatam.repository.UserRepository;
import org.nic.ivfrt.suswagatam.repository.UserSessionRepository;
import org.nic.ivfrt.suswagatam.util.PasswordGenerator;
import dev.samstevens.totp.code.*;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.*;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserSessionRepository sessionRepository;
    private final UserAllowedIpRepository allowedIpRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder             passwordEncoder;
    private final UserMapper                  userMapper;
    private final AuditService                auditService;
    private final MfaEncryptionService        mfaEncryptionService;
    private final AppProperties               appProperties;
    private final RedisTemplate<String, String> redisTemplate;

    // Redis key prefix for MFA rate limiting
    private static final String MFA_ATTEMPT_PREFIX = "mfa:attempts:";
    private static final int    MFA_MAX_ATTEMPTS   = 5;
    private static final int    MFA_WINDOW_MINUTES = 10;

    // ── Read ──────────────────────────────────────────────────────────────────

    @Cacheable(value = "user", key = "#id")
    public UserResponse getUser(UUID id) {
        return userMapper.toResponse(findById(id));
    }

    public Page<UserResponse> listUsers(String search, String status, Pageable pageable) {
        UserStatus st = (status != null && !status.isBlank()) ? UserStatus.valueOf(status) : null;
        return userRepository.findAllWithFilters(search, st, pageable)
                .map(userMapper::toResponse);
    }

    public List<SessionResponse> getSessions(UUID userId) {
        return sessionRepository.findActiveByUserId(userId, Instant.now())
                .stream().map(userMapper::toSessionResponse).toList();
    }

    // ── Utilities ─────────────────────────────────────────────────────────────

    /**
     * Generate a secure temporary password for first-login scenarios.
     * This password must be changed on the user's first login.
     *
     * @return A secure temporary password
     */
    public String generateTemporaryPassword() {
        return PasswordGenerator.generateTemporaryPassword();
    }

    // ── Create ────────────────────────────────────────────────────────────────

    @Transactional
    @CacheEvict(value = "user", key = "#result.id()")
    public UserResponse createUser(CreateUserRequest req, UUID actorId, String actorUsername, String actorIp) {
        if (userRepository.existsByEmail(req.email())) {
            throw new DuplicateResourceException("email", req.email());
        }
        if (userRepository.existsByUsername(req.username())) {
            throw new DuplicateResourceException("username", req.username());
        }

        Set<Role> roles = resolveRoles(req.roles());

        User user = User.builder()
                .username(req.username())
                .email(req.email())
                .passwordHash(passwordEncoder.encode(req.password()))
                .firstName(req.firstName())
                .lastName(req.lastName())
                .phone(req.phone())
                .roles(roles)
                .status(UserStatus.ACTIVE)
                .mustChangePassword(req.mustChangePassword())
                .build();

        User saved = userRepository.save(user);
        auditService.logSuccess(AuditService.USER_CREATED, "User", saved.getId().toString(),
                actorId, actorUsername, actorIp);
        return userMapper.toResponse(saved);
    }

    // ── Update ────────────────────────────────────────────────────────────────

    @Transactional
    @CacheEvict(value = "user", key = "#id")
    public UserResponse updateUser(UUID id, UpdateUserRequest req, UUID actorId, String actorUsername, String actorIp) {
        User user = findById(id);
        if (req.firstName() != null) user.setFirstName(req.firstName());
        if (req.lastName()  != null) user.setLastName(req.lastName());
        if (req.phone()     != null) user.setPhone(req.phone());
        if (req.timezone()  != null) user.setTimezone(req.timezone());
        User saved = userRepository.save(user);
        auditService.logSuccess(AuditService.USER_UPDATED, "User", id.toString(), actorId, actorUsername, actorIp);
        return userMapper.toResponse(saved);
    }

    @Transactional
    @CacheEvict(value = "user", key = "#id")
    public UserResponse setStatus(UUID id, UserStatus status, UUID actorId, String actorUsername, String actorIp) {
        User user = findById(id);
        user.setStatus(status);
        User saved = userRepository.save(user);
        String event = status == UserStatus.ACTIVE ? AuditService.USER_REACTIVATED : AuditService.USER_DEACTIVATED;
        auditService.logSuccess(event, "User", id.toString(), actorId, actorUsername, actorIp);
        return userMapper.toResponse(saved);
    }

    @Transactional
    @CacheEvict(value = "user", key = "#id")
    public UserResponse assignRoles(UUID id, Set<String> roleNames, UUID actorId, String actorUsername, String actorIp) {
        User user  = findById(id);
        Set<Role> roles = resolveRoles(roleNames);
        user.setRoles(roles);
        User saved = userRepository.save(user);
        auditService.logSuccess(AuditService.ROLE_ASSIGNED, "User", id.toString(), actorId, actorUsername, actorIp);
        return userMapper.toResponse(saved);
    }

    // ── Delete ────────────────────────────────────────────────────────────────

    @Transactional
    @CacheEvict(value = "user", key = "#id")
    public void deleteUser(UUID id, UUID actorId, String actorUsername, String actorIp) {
        User user = findById(id);
        refreshTokenRepository.revokeAllByUserId(id);
        sessionRepository.deleteByUserId(id);
        userRepository.delete(user);
        auditService.logSuccess(AuditService.USER_DELETED, "User", id.toString(), actorId, actorUsername, actorIp);
    }

    // ── Sessions ──────────────────────────────────────────────────────────────

    @Transactional
    public void revokeSession(UUID userId, UUID sessionId, UUID actorId, String actorUsername, String actorIp) {
        sessionRepository.findById(sessionId).ifPresent(s -> {
            if (!s.getUser().getId().equals(userId)) throw new BusinessException("FORBIDDEN", "Session does not belong to user");
            sessionRepository.delete(s);
            auditService.logSuccess(AuditService.SESSION_REVOKED, "Session", sessionId.toString(), actorId, actorUsername, actorIp);
        });
    }

    @Transactional
    public void revokeAllSessions(UUID userId, UUID actorId, String actorUsername, String actorIp) {
        sessionRepository.deleteByUserId(userId);
        refreshTokenRepository.revokeAllByUserId(userId);
        auditService.logSuccess(AuditService.SESSION_REVOKED, "User", userId.toString(), actorId, actorUsername, actorIp);
    }

    // ── MFA Setup ─────────────────────────────────────────────────────────────

    /**
     * Initiate MFA setup. Generates a TOTP secret (encrypted at rest),
     * an otpauth:// QR URL, and 8 hashed backup codes.
     * MFA is NOT yet enabled until confirmMfa() succeeds.
     */
    @Transactional
    @CacheEvict(value = "user", key = "#userId")
    public MfaSetupResponse setupMfa(UUID userId) {
        User user = findById(userId);

        if (user.isMfaEnabled()) {
            throw new BusinessException("MFA_ALREADY_ENABLED", "MFA is already enabled for this account");
        }

        // Generate a fresh TOTP secret (32-char Base32)
        String plainSecret = new DefaultSecretGenerator().generate();

        // Encrypt before storing
        String encryptedSecret = mfaEncryptionService.encrypt(plainSecret);

        // Build Google Authenticator-compatible otpauth URI
        String issuer    = "SuSwagatam";
        String label     = issuer + ":" + user.getEmail();
        String qrCodeUrl = String.format(
            "otpauth://totp/%s?secret=%s&issuer=%s&algorithm=SHA1&digits=6&period=30",
            java.net.URLEncoder.encode(label, java.nio.charset.StandardCharsets.UTF_8),
            plainSecret, issuer
        );

        // Generate 8 plaintext backup codes and hash them for storage
        List<String> plainBackupCodes   = generatePlainBackupCodes(8);
        List<String> hashedBackupCodes  = plainBackupCodes.stream()
                .map(mfaEncryptionService::hashBackupCode)
                .toList();

        user.setMfaSecret(encryptedSecret);
        user.setMfaBackupCodes(String.join(",", hashedBackupCodes));
        user.setMfaEnabled(false); // pending confirmation
        userRepository.save(user);

        log.info("MFA setup initiated for user {}", user.getUsername());

        // Return plaintext secret & backup codes — only shown once
        return new MfaSetupResponse(plainSecret, qrCodeUrl, plainBackupCodes);
    }

    /**
     * Confirm MFA setup. Verifies the user's first TOTP code,
     * then activates MFA on the account.
     */
    @Transactional
    @CacheEvict(value = "user", key = "#userId")
    public void confirmMfa(UUID userId, String code, UUID actorId, String actorUsername, String actorIp) {
        User user = findById(userId);

        if (user.getMfaSecret() == null) {
            throw new BusinessException("MFA_NOT_SETUP", "MFA setup not initiated — call /setup first");
        }
        if (user.isMfaEnabled()) {
            throw new BusinessException("MFA_ALREADY_ENABLED", "MFA is already active");
        }

        // Check TOTP attempt rate limit
        checkMfaRateLimit(userId.toString());

        String plainSecret = mfaEncryptionService.decrypt(user.getMfaSecret());
        if (!verifyTotpCode(plainSecret, code)) {
            recordMfaAttempt(userId.toString());
            throw new BusinessException("INVALID_MFA_CODE", "Incorrect verification code — check your authenticator app time sync");
        }

        clearMfaAttempts(userId.toString());
        user.setMfaEnabled(true);
        userRepository.save(user);

        auditService.logSuccess(AuditService.MFA_ENABLED, "User", userId.toString(), actorId, actorUsername, actorIp);
        log.info("MFA successfully enabled for user {}", user.getUsername());
    }

    /**
     * Disable MFA. Requires current password for self-service, or admin override.
     */
    @Transactional
    @CacheEvict(value = "user", key = "#userId")
    public void disableMfa(UUID userId, String currentPassword, UUID actorId, String actorUsername, String actorIp) {
        User user = findById(userId);

        // Always require password confirmation for MFA disable (even for admins acting on own account)
        if (userId.equals(actorId)) {
            if (currentPassword == null || currentPassword.isBlank()) {
                throw new BusinessException("PASSWORD_REQUIRED", "Current password is required to disable MFA");
            }
            if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
                throw new BusinessException("INVALID_PASSWORD", "Incorrect password");
            }
        }

        user.setMfaEnabled(false);
        user.setMfaSecret(null);
        user.setMfaBackupCodes(null);
        userRepository.save(user);

        auditService.logSuccess(AuditService.MFA_DISABLED, "User", userId.toString(), actorId, actorUsername, actorIp);
        log.info("MFA disabled for user {} by {}", user.getUsername(), actorUsername);
    }

    // ── IP-Based Access Restrictions ──────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<AllowedIpResponse> getAllowedIps(UUID userId) {
        User user = findById(userId);
        List<UserAllowedIp> ips = allowedIpRepository.findAllByUserId(user.getId());
        return userMapper.toAllowedIpResponseList(ips);
    }

    @Transactional
    @CacheEvict(value = "user", key = "#userId")
    public AllowedIpResponse addAllowedIp(UUID userId, AddAllowedIpRequest req,
                                          UUID actorId, String actorUsername, String actorIp) {
        User user = findById(userId);

        // Validate IP address format (basic validation)
        if (!isValidIpAddress(req.ipAddress())) {
            throw new BusinessException("INVALID_IP_FORMAT", "Invalid IP address format");
        }

        // Check max 5 IPs per user
        long activeCount = allowedIpRepository.countActiveByUserId(userId);
        if (activeCount >= 5) {
            throw new BusinessException("IP_LIMIT_EXCEEDED",
                    "Maximum 5 allowed IP addresses per user. Please remove an existing IP first.");
        }

        // Check for duplicate IP
        if (allowedIpRepository.findByUserIdAndIpAddress(userId, req.ipAddress()).isPresent()) {
            throw new DuplicateResourceException("IP address", req.ipAddress());
        }

        UserAllowedIp allowedIp = UserAllowedIp.builder()
                .user(user)
                .ipAddress(req.ipAddress())
                .description(req.description())
                .active(true)
                .build();

        UserAllowedIp saved = allowedIpRepository.save(allowedIp);

        auditService.logSuccess(AuditService.USER_UPDATED, "User", userId.toString(),
                actorId, actorUsername, actorIp,
                Map.of("action", "add_allowed_ip", "ip", req.ipAddress()));
        log.info("Added allowed IP {} to user {} by {}", req.ipAddress(), user.getUsername(), actorUsername);

        return userMapper.toAllowedIpResponse(saved);
    }

    @Transactional
    @CacheEvict(value = "user", key = "#userId")
    public AllowedIpResponse updateAllowedIp(UUID userId, UUID ipId, UpdateAllowedIpRequest req,
                                             UUID actorId, String actorUsername, String actorIp) {
        User user = findById(userId);
        UserAllowedIp allowedIp = allowedIpRepository.findById(ipId)
                .filter(ip -> ip.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Allowed IP", ipId));

        if (req.description() != null) {
            allowedIp.setDescription(req.description());
        }
        if (req.isActive() != null) {
            allowedIp.setActive(req.isActive());
        }

        UserAllowedIp updated = allowedIpRepository.save(allowedIp);

        auditService.logSuccess(AuditService.USER_UPDATED, "User", userId.toString(),
                actorId, actorUsername, actorIp,
                Map.of("action", "update_allowed_ip", "ip", allowedIp.getIpAddress()));
        log.info("Updated allowed IP {} for user {} by {}", allowedIp.getIpAddress(), user.getUsername(), actorUsername);

        return userMapper.toAllowedIpResponse(updated);
    }

    @Transactional
    @CacheEvict(value = "user", key = "#userId")
    public void removeAllowedIp(UUID userId, UUID ipId,
                                UUID actorId, String actorUsername, String actorIp) {
        User user = findById(userId);
        UserAllowedIp allowedIp = allowedIpRepository.findById(ipId)
                .filter(ip -> ip.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Allowed IP", ipId));

        allowedIpRepository.delete(allowedIp);

        auditService.logSuccess(AuditService.USER_UPDATED, "User", userId.toString(),
                actorId, actorUsername, actorIp,
                Map.of("action", "remove_allowed_ip", "ip", allowedIp.getIpAddress()));
        log.info("Removed allowed IP {} from user {} by {}", allowedIp.getIpAddress(), user.getUsername(), actorUsername);
    }

    /**
     * Validates IPv4 and IPv6 address formats.
     * Uses Java's InetAddress for robust validation of both IPv4 and IPv6 addresses.
     */
    private boolean isValidIpAddress(String ip) {
        if (ip == null || ip.isBlank()) {
            return false;
        }
        try {
            java.net.InetAddress.getByName(ip);
            return true;
        } catch (java.net.UnknownHostException e) {
            return false;
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    public User findById(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
    }

    private Set<Role> resolveRoles(Set<String> roleNames) {
        return roleNames.stream()
                .map(name -> {
                    String normalized = name.startsWith("ROLE_") ? name : "ROLE_" + name.toUpperCase();
                    return roleRepository.findByName(normalized)
                            .orElseThrow(() -> new ResourceNotFoundException("Role", normalized));
                })
                .collect(Collectors.toSet());
    }

    /** Generate human-readable backup codes in format XXXX-XXXX-XXXX */
    private List<String> generatePlainBackupCodes(int count) {
        List<String> codes = new ArrayList<>();
        java.security.SecureRandom rng = new java.security.SecureRandom();
        for (int i = 0; i < count; i++) {
            String a = String.format("%04X", rng.nextInt(0xFFFF));
            String b = String.format("%04X", rng.nextInt(0xFFFF));
            String c = String.format("%04X", rng.nextInt(0xFFFF));
            codes.add(a + "-" + b + "-" + c);
        }
        return codes;
    }

    /** Verify a TOTP code (with ±1 window tolerance for clock skew) */
    boolean verifyTotpCode(String plainSecret, String code) {
        try {
            CodeGenerator gen = new DefaultCodeGenerator();
            DefaultCodeVerifier verifier = new DefaultCodeVerifier(gen, new SystemTimeProvider());
            verifier.setTimePeriod(30);
            verifier.setAllowedTimePeriodDiscrepancy(1); // allow ±30s clock skew
            return verifier.isValidCode(plainSecret, code);
        } catch (Exception e) {
            log.error("TOTP verification error: {}", e.getMessage());
            return false;
        }
    }

    /** Verify a backup code. Returns true and marks it used if valid. */
    @Transactional
    public boolean verifyAndConsumeBackupCode(User user, String code) {
        if (user.getMfaBackupCodes() == null) return false;
        String inputHash = mfaEncryptionService.hashBackupCode(code.trim().toUpperCase());
        List<String> stored = new ArrayList<>(Arrays.asList(user.getMfaBackupCodes().split(",")));
        boolean found = stored.remove(inputHash);
        if (found) {
            user.setMfaBackupCodes(stored.isEmpty() ? null : String.join(",", stored));
            userRepository.save(user);
        }
        return found;
    }

    // ── MFA Rate Limiting (Redis) ─────────────────────────────────────────────

    private void checkMfaRateLimit(String userId) {
        String key = MFA_ATTEMPT_PREFIX + userId;
        String val = redisTemplate.opsForValue().get(key);
        if (val != null && Integer.parseInt(val) >= MFA_MAX_ATTEMPTS) {
            throw new BusinessException("MFA_RATE_LIMITED",
                "Too many MFA verification attempts. Try again in " + MFA_WINDOW_MINUTES + " minutes.");
        }
    }

    private void recordMfaAttempt(String userId) {
        String key = MFA_ATTEMPT_PREFIX + userId;
        redisTemplate.opsForValue().increment(key);
        redisTemplate.expire(key, MFA_WINDOW_MINUTES, TimeUnit.MINUTES);
    }

    private void clearMfaAttempts(String userId) {
        redisTemplate.delete(MFA_ATTEMPT_PREFIX + userId);
    }
}
