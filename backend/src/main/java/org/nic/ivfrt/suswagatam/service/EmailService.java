package org.nic.ivfrt.suswagatam.service;

import org.nic.ivfrt.suswagatam.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;
    private final AppProperties  appProperties;

    @Async("taskExecutor")
    public void sendPasswordResetEmail(String to, String firstName, String token) {
        String resetUrl = appProperties.getFrontendUrl() + "/reset-password?token=" + token;
        String html = """
                <div style="font-family:sans-serif;max-width:480px;margin:auto;">
                  <h2 style="color:#7c3aed;">Reset your password</h2>
                  <p>Hi %s,</p>
                  <p>We received a request to reset your password. Click the link below to continue.</p>
                  <a href="%s" style="display:inline-block;background:#7c3aed;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
                    Reset Password
                  </a>
                  <p style="color:#64748b;font-size:0.875rem;margin-top:16px;">
                    This link expires in %d minutes. If you did not request this, ignore this email.
                  </p>
                </div>
                """.formatted(firstName, resetUrl,
                appProperties.getSecurity().getPasswordResetTokenExpiryMinutes());
        sendHtml(to, "Reset your SuSwagatam password", html);
    }

    @Async("taskExecutor")
    public void sendEmailVerification(String to, String firstName, String token) {
        String verifyUrl = appProperties.getFrontendUrl() + "/verify-email?token=" + token;
        String html = """
                <div style="font-family:sans-serif;max-width:480px;margin:auto;">
                  <h2 style="color:#7c3aed;">Verify your email</h2>
                  <p>Hi %s, welcome to SuSwagatam!</p>
                  <a href="%s" style="display:inline-block;background:#7c3aed;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
                    Verify Email
                  </a>
                  <p style="color:#64748b;font-size:0.875rem;margin-top:16px;">Link expires in 24 hours.</p>
                </div>
                """.formatted(firstName, verifyUrl);
        sendHtml(to, "Verify your SuSwagatam email", html);
    }

    @Async("taskExecutor")
    public void sendLoginAlert(String to, String firstName, String ip, String device) {
        String html = """
                <div style="font-family:sans-serif;max-width:480px;margin:auto;">
                  <h2 style="color:#f59e0b;">New login detected</h2>
                  <p>Hi %s,</p>
                  <p>A new login was detected to your account:</p>
                  <ul>
                    <li><strong>IP:</strong> %s</li>
                    <li><strong>Device:</strong> %s</li>
                  </ul>
                  <p style="color:#64748b;font-size:0.875rem;">If this was not you, please reset your password immediately.</p>
                </div>
                """.formatted(firstName, ip, device);
        sendHtml(to, "New login to your SuSwagatam account", html);
    }

    private void sendHtml(String to, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(appProperties.getMail().getFrom(), appProperties.getMail().getFromName());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send email to {}: {}", to, e.getMessage(), e);
        }
    }
}
