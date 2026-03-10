package org.nic.ivfrt.suswagatam.service;

import org.nic.ivfrt.suswagatam.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.nic.ivfrt.suswagatam.repository.PasswordResetTokenRepository;
import org.nic.ivfrt.suswagatam.repository.RefreshTokenRepository;
import org.nic.ivfrt.suswagatam.repository.UserSessionRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class CleanupScheduler {

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserSessionRepository sessionRepository;
    private final PasswordResetTokenRepository prtRepository;

    /** Run every hour */
    @Scheduled(fixedDelay = 3_600_000)
    @Transactional
    public void cleanExpiredTokens() {
        Instant now = Instant.now();
        int refreshDeleted = refreshTokenRepository.deleteExpiredAndRevoked(now);
        int sessionsDeleted = sessionRepository.deleteExpiredBefore(now);
        int prtDeleted = prtRepository.deleteExpiredAndUsed(now);

        if (refreshDeleted + sessionsDeleted + prtDeleted > 0) {
            log.info("Cleanup: removed {} refresh tokens, {} sessions, {} password-reset tokens",
                    refreshDeleted, sessionsDeleted, prtDeleted);
        }
    }
}
