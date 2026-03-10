package org.nic.ivfrt.suswagatam.service;

import org.nic.ivfrt.suswagatam.config.AppProperties;
import org.nic.ivfrt.suswagatam.dto.request.AuthRequests.*;
import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import org.nic.ivfrt.suswagatam.entity.*;
import org.nic.ivfrt.suswagatam.entity.*;
import org.nic.ivfrt.suswagatam.exception.BusinessException;
import org.nic.ivfrt.suswagatam.exception.ResourceNotFoundException;
import org.nic.ivfrt.suswagatam.mapper.UserMapper;
import org.nic.ivfrt.suswagatam.repository.*;
import org.nic.ivfrt.suswagatam.repository.PasswordResetTokenRepository;
import org.nic.ivfrt.suswagatam.repository.RefreshTokenRepository;
import org.nic.ivfrt.suswagatam.repository.UserRepository;
import org.nic.ivfrt.suswagatam.repository.UserSessionRepository;
import org.nic.ivfrt.suswagatam.security.JwtService;
import org.nic.ivfrt.suswagatam.security.UserPrincipal;
import org.nic.ivfrt.suswagatam.util.HashUtil;
import org.nic.ivfrt.suswagatam.util.RequestUtil;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.authentication.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final JwtService                     jwtService;
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserSessionRepository sessionRepository;
    private final UserAllowedIpRepository allowedIpRepository;
    private final PasswordResetTokenRepository prtRepository;
    private final PasswordEncoder                passwordEncoder;
    private final AppProperties                  appProperties;
    private final UserMapper                     userMapper;
    private final AuditService                   auditService;
    private final EmailService                   emailService;
    private final UserService                    userService;
    private final MfaEncryptionService           mfaEncryptionService;
    private final RedisTemplate<String, String>  redisTemplate;

    // Redis key prefixes
    private static final String MFA_PENDING_PREFIX  = "mfa:pending:";
    private static final String MFA_ATTEMPT_PREFIX  = "mfa:login:attempts:";
    private static final int    MFA_PENDING_TTL_MIN = 5;
    private static final int    MFA_MAX_ATTEMPTS    = 5;
    private static final int    MFA_WINDOW_MIN      = 10;

    // ── Login ─────────────────────────────────────────────────────────────────

    @Transactional
    public AuthResponse login(LoginRequest req, HttpServletRequest httpReq) {
        String ip = RequestUtil.extractIp(httpReq);

        User user = userRepository.findByEmailOrUsername(req.usernameOrEmail(), req.usernameOrEmail())
                .orElseThrow(() -> {
                    // Log with minimal info (no username disclosure in logs)
                    auditService.logFailure(AuditService.LOGIN_FAILED, "User", null,
                            null, "[redacted]", ip, "User not found", AuditSeverity.WARNING);
                    return new BadCredentialsException("Invalid credentials");
                });

        if (user.isLocked()) {
            auditService.logFailure(AuditService.LOGIN_FAILED, "User", user.getId().toString(),
                    user.getId(), user.getUsername(), ip, "Account locked", AuditSeverity.WARNING);
            long secondsLeft = user.getLockedUntil().getEpochSecond() - Instant.now().getEpochSecond();
            long minutesLeft = Math.max(1, secondsLeft / 60);
            throw new LockedException("Account locked. Try again in " + minutesLeft + " minute(s).");
        }

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            handleFailedLogin(user, ip);
            throw new BadCredentialsException("Invalid credentials");
        }

        if (!user.isActive()) {
            throw new DisabledException("Account is not active. Contact your administrator.");
        }

        // Validate IP address restriction (if configured)
        validateIpRestriction(user, ip);

        // Clear failed attempts on successful password
        user.resetFailedAttempts();
        userRepository.save(user);

        if (user.isMfaEnabled()) {
            String mfaToken = UUID.randomUUID().toString();
            redisTemplate.opsForValue().set(
                MFA_PENDING_PREFIX + mfaToken,
                user.getId().toString(),
                MFA_PENDING_TTL_MIN, TimeUnit.MINUTES
            );
            log.info("MFA required for user {}, mfaToken issued", user.getUsername());
            return new AuthResponse(true, mfaToken, null, null, 0, null);
        }

        return completeLogin(user, ip, httpReq);
    }

    // ── MFA Verify (TOTP code) ────────────────────────────────────────────────

    @Transactional
    public AuthResponse verifyMfa(MfaVerifyRequest req, HttpServletRequest httpReq) {
        String ip = RequestUtil.extractIp(httpReq);

        String userIdObj = redisTemplate.opsForValue().get(MFA_PENDING_PREFIX + req.mfaToken());
        if (userIdObj == null) {
            throw new BusinessException("MFA_TOKEN_EXPIRED",
                "Session expired or invalid. Please start login again.");
        }

        UUID userId = UUID.fromString(userIdObj);
        User user   = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        // Rate limit MFA login attempts
        checkMfaLoginRateLimit(userId.toString(), ip);

        String plainSecret = mfaEncryptionService.decrypt(user.getMfaSecret());

        if (!userService.verifyTotpCode(plainSecret, req.code())) {
            recordMfaLoginAttempt(userId.toString());
            auditService.logFailure(AuditService.LOGIN_FAILED, "User", userId.toString(),
                    userId, user.getUsername(), ip, "Invalid TOTP code", AuditSeverity.WARNING);
            throw new BusinessException("INVALID_MFA_CODE",
                "Invalid verification code. Ensure your device clock is correct and try again.");
        }

        clearMfaLoginAttempts(userId.toString());
        redisTemplate.delete(MFA_PENDING_PREFIX + req.mfaToken());
        return completeLogin(user, ip, httpReq);
    }

    // ── MFA Verify via Backup Code ────────────────────────────────────────────

    @Transactional
    public AuthResponse verifyMfaWithBackupCode(MfaBackupRequest req, HttpServletRequest httpReq) {
        String ip = RequestUtil.extractIp(httpReq);

        String userIdObj = redisTemplate.opsForValue().get(MFA_PENDING_PREFIX + req.mfaToken());
        if (userIdObj == null) {
            throw new BusinessException("MFA_TOKEN_EXPIRED",
                "Session expired or invalid. Please start login again.");
        }

        UUID userId = UUID.fromString(userIdObj);
        User user   = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        checkMfaLoginRateLimit(userId.toString(), ip);

        if (!userService.verifyAndConsumeBackupCode(user, req.backupCode())) {
            recordMfaLoginAttempt(userId.toString());
            auditService.logFailure(AuditService.LOGIN_FAILED, "User", userId.toString(),
                    userId, user.getUsername(), ip, "Invalid backup code", AuditSeverity.WARNING);
            throw new BusinessException("INVALID_BACKUP_CODE",
                "Invalid backup code. Each code can only be used once.");
        }

        clearMfaLoginAttempts(userId.toString());
        redisTemplate.delete(MFA_PENDING_PREFIX + req.mfaToken());

        auditService.logSuccess(AuditService.USER_LOGIN, "User", userId.toString(),
                userId, user.getUsername(), ip,
                java.util.Map.of("method", "backup_code"));

        return completeLogin(user, ip, httpReq);
    }

    // ── Refresh Token ─────────────────────────────────────────────────────────

    @Transactional
    public AuthResponse refresh(RefreshTokenRequest req, HttpServletRequest httpReq) {
        String ip = RequestUtil.extractIp(httpReq);
        String hash = HashUtil.sha256(req.refreshToken());

        RefreshToken token = refreshTokenRepository.findValidByHash(hash, Instant.now())
                .orElseThrow(() -> new BusinessException("INVALID_REFRESH_TOKEN",
                    "Refresh token is invalid or expired. Please log in again."));

        // Rotate the refresh token (invalidate old, issue new)
        token.revoke();
        refreshTokenRepository.save(token);

        User user = token.getUser();
        if (!user.isActive()) {
            auditService.logFailure(AuditService.TOKEN_REFRESH, "User", user.getId().toString(),
                    user.getId(), user.getUsername(), ip, "Account not active", AuditSeverity.WARNING);
            throw new DisabledException("Account is not active.");
        }

        String newRawRefresh = jwtService.generateRefreshToken();
        saveRefreshToken(newRawRefresh, user, ip);
        String accessToken = buildAccessToken(user);

        auditService.logSuccess(AuditService.TOKEN_REFRESH, "User", user.getId().toString(),
                user.getId(), user.getUsername(), ip);

        return new AuthResponse(false, null, accessToken, newRawRefresh,
                appProperties.getJwt().getAccessTokenExpiryMs() / 1000, userMapper.toResponse(user));
    }

    // ── Logout ────────────────────────────────────────────────────────────────

    @Transactional
    public void logout(String refreshToken, User currentUser, HttpServletRequest httpReq) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            String hash = HashUtil.sha256(refreshToken);
            refreshTokenRepository.findByTokenHash(hash).ifPresent(t -> {
                t.revoke();
                refreshTokenRepository.save(t);
            });
        }

        // Expire the current session
        String ip = RequestUtil.extractIp(httpReq);
        sessionRepository.findActiveByUserIdAndIp(currentUser.getId(), ip, Instant.now())
                .ifPresent(s -> {
                    s.setExpiresAt(Instant.now());
                    sessionRepository.save(s);
                });

        auditService.logSuccess(AuditService.USER_LOGOUT, "User", currentUser.getId().toString(),
                currentUser.getId(), currentUser.getUsername(), ip);
    }

    // ── Forgot / Reset Password ───────────────────────────────────────────────

    @Transactional
    public void forgotPassword(ForgotPasswordRequest req, HttpServletRequest httpReq) {
        String ip = RequestUtil.extractIp(httpReq);
        // Always return success to prevent user enumeration
        userRepository.findByEmail(req.email()).ifPresent(user -> {
            prtRepository.deleteByUserId(user.getId());
            String rawToken = UUID.randomUUID().toString();
            int expiryMin = appProperties.getSecurity().getPasswordResetTokenExpiryMinutes();
            prtRepository.save(PasswordResetToken.builder()
                    .tokenHash(HashUtil.sha256(rawToken))
                    .user(user)
                    .expiresAt(Instant.now().plusSeconds(expiryMin * 60L))
                    .build());
            emailService.sendPasswordResetEmail(user.getEmail(), user.getFirstName(), rawToken);
            log.info("Password reset initiated for {} from {}", user.getEmail(), ip);
        });
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        String hash = HashUtil.sha256(req.token());
        PasswordResetToken prt = prtRepository.findValidByHash(hash, Instant.now())
                .orElseThrow(() -> new BusinessException("INVALID_RESET_TOKEN",
                    "Reset link is invalid or has expired. Please request a new one."));

        User user = prt.getUser();
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);

        prt.setUsed(true);
        prt.setUsedAt(Instant.now());
        prtRepository.save(prt);

        refreshTokenRepository.revokeAllByUserId(user.getId());
        auditService.logSuccess(AuditService.PASSWORD_RESET, "User", user.getId().toString(),
                user.getId(), user.getUsername(), null);
    }

    // ── Change Password ───────────────────────────────────────────────────────

    @Transactional
    public void changePassword(ChangePasswordRequest req, User currentUser, HttpServletRequest httpReq) {
        if (!passwordEncoder.matches(req.currentPassword(), currentUser.getPasswordHash())) {
            throw new BusinessException("INVALID_CURRENT_PASSWORD", "Current password is incorrect.");
        }
        // Prevent password reuse (compare against current hash)
        if (passwordEncoder.matches(req.newPassword(), currentUser.getPasswordHash())) {
            throw new BusinessException("PASSWORD_REUSE", "New password must be different from current password.");
        }
        currentUser.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        currentUser.setMustChangePassword(false);
        userRepository.save(currentUser);

        refreshTokenRepository.revokeAllByUserId(currentUser.getId());
        auditService.logSuccess(AuditService.PASSWORD_CHANGED, "User", currentUser.getId().toString(),
                currentUser.getId(), currentUser.getUsername(), RequestUtil.extractIp(httpReq));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private AuthResponse completeLogin(User user, String ip, HttpServletRequest httpReq) {
        userRepository.recordSuccessfulLogin(user.getId(), Instant.now(), ip);
        String rawRefresh = jwtService.generateRefreshToken();
        saveRefreshToken(rawRefresh, user, ip);
        createSession(user, ip, httpReq);
        String accessToken = buildAccessToken(user);
        auditService.logSuccess(AuditService.USER_LOGIN, "User", user.getId().toString(),
                user.getId(), user.getUsername(), ip);
        return new AuthResponse(false, null, accessToken, rawRefresh,
                appProperties.getJwt().getAccessTokenExpiryMs() / 1000, userMapper.toResponse(user));
    }

    private String buildAccessToken(User user) {
        UserPrincipal principal = new UserPrincipal(user);
        Map<String, Object> claims = new HashMap<>();
        claims.put("userId", user.getId().toString());
        claims.put("roles", user.getRoles().stream().map(Role::getName).toList());
        return jwtService.generateAccessToken(principal, claims);
    }

    private void saveRefreshToken(String rawToken, User user, String ip) {
        Instant expires = Instant.now().plusMillis(appProperties.getJwt().getRefreshTokenExpiryMs());
        refreshTokenRepository.save(RefreshToken.builder()
                .tokenHash(HashUtil.sha256(rawToken))
                .user(user)
                .expiresAt(expires)
                .ipAddress(ip)
                .build());
    }

    private void createSession(User user, String ip, HttpServletRequest httpReq) {
        Instant expires = Instant.now().plusMillis(appProperties.getJwt().getRefreshTokenExpiryMs());
        String ua = httpReq.getHeader("User-Agent");
        sessionRepository.save(UserSession.builder()
                .user(user)
                .ipAddress(ip)
                .browser(RequestUtil.extractBrowser(ua))
                .os(RequestUtil.extractOs(ua))
                .deviceName(RequestUtil.extractDevice(ua))
                .deviceType("desktop")
                .expiresAt(expires)
                .build());
    }

    private void handleFailedLogin(User user, String ip) {
        user.incrementFailedAttempts();
        int maxAttempts = appProperties.getSecurity().getMaxFailedAttempts();
        if (user.getFailedAttempts() >= maxAttempts) {
            int lockMinutes = appProperties.getSecurity().getLockoutDurationMinutes();
            user.setLockedUntil(Instant.now().plusSeconds(lockMinutes * 60L));
            log.warn("Account {} locked for {} minutes after {} failed attempts",
                user.getEmail(), lockMinutes, maxAttempts);
        }
        userRepository.save(user);
        auditService.logFailure(AuditService.LOGIN_FAILED, "User", user.getId().toString(),
                user.getId(), user.getUsername(), ip, "Invalid password", AuditSeverity.WARNING);
    }

    // ── MFA Login Rate Limiting ───────────────────────────────────────────────

    private void checkMfaLoginRateLimit(String userId, String ip) {
        String key = MFA_ATTEMPT_PREFIX + userId;
        String val = redisTemplate.opsForValue().get(key);
        if (val != null && Integer.parseInt(val) >= MFA_MAX_ATTEMPTS) {
            throw new BusinessException("MFA_RATE_LIMITED",
                "Too many MFA attempts. Please wait " + MFA_WINDOW_MIN + " minutes and try again.");
        }
    }

    private void recordMfaLoginAttempt(String userId) {
        String key = MFA_ATTEMPT_PREFIX + userId;
        redisTemplate.opsForValue().increment(key);
        redisTemplate.expire(key, MFA_WINDOW_MIN, TimeUnit.MINUTES);
    }

    private void clearMfaLoginAttempts(String userId) {
        redisTemplate.delete(MFA_ATTEMPT_PREFIX + userId);
    }

    // ── IP-Based Access Restriction ───────────────────────────────────────────

    /**
     * Validates that the login IP is within the user's whitelist (if configured).
     * 
     * Security considerations:
     * - If user has no allowed IPs configured, no restriction is applied
     * - If user has allowed IPs configured, login IP must match one of them exactly
     * - Updates lastUsedAt timestamp on successful match
     * - Throws BusinessException if IP is not whitelisted but restriction is active
     */
    private void validateIpRestriction(User user, String loginIp) {
        List<UserAllowedIp> allowedIps = allowedIpRepository.findAllActiveByUserId(user.getId());
        
        // No restriction if user has no allowed IPs configured
        if (allowedIps.isEmpty()) {
            return;
        }
        
        // Check if login IP matches any allowed IP
        boolean ipMatches = allowedIps.stream()
                .anyMatch(allowedIp -> allowedIp.getIpAddress().equalsIgnoreCase(loginIp));
        
        if (!ipMatches) {
            auditService.logFailure(AuditService.LOGIN_FAILED, "User", user.getId().toString(),
                    user.getId(), user.getUsername(), loginIp, 
                    "IP address not whitelisted. Allowed IPs: " + 
                    allowedIps.stream().map(UserAllowedIp::getIpAddress).toList(),
                    AuditSeverity.WARNING);
            throw new BusinessException("IP_NOT_WHITELISTED",
                    "Your current IP address is not authorized for this account. " +
                    "Please contact your administrator or try from an authorized device.");
        }
        
        // Update lastUsedAt timestamp for this IP
        updateIpLastUsed(loginIp, user.getId());
    }

    /**
     * Updates the lastUsedAt timestamp for an allowed IP.
     * This helps track activity and identify unused/old IPs.
     */
    private void updateIpLastUsed(String ipAddress, UUID userId) {
        allowedIpRepository.findByUserIdAndIpAddress(userId, ipAddress)
                .ifPresent(ip -> {
                    ip.setLastUsedAt(Instant.now());
                    allowedIpRepository.save(ip);
                });
    }
}
