package org.nic.ivfrt.suswagatam.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Jwt      jwt      = new Jwt();
    private final Security security = new Security();
    private final RateLimit rateLimit = new RateLimit();
    private final Cors cors = new Cors();
    private final Mail mail = new Mail();
    private final Mfa  mfa  = new Mfa();
    private String frontendUrl;

    @Data
    public static class Jwt {
        private String secret;
        private long accessTokenExpiryMs  = 900_000L;      // 15 min
        private long refreshTokenExpiryMs = 604_800_000L;  // 7 days
        private String issuer = "suswagatam.io";
    }

    @Data
    public static class Security {
        private int bcryptStrength = 12;
        private int maxFailedAttempts = 5;
        private int lockoutDurationMinutes = 30;
        private int passwordResetTokenExpiryMinutes = 15;
        private int emailVerificationTokenExpiryHours = 24;
    }

    @Data
    public static class Mfa {
        /** Base64-encoded 32-byte AES-256 key for encrypting TOTP secrets */
        private String encryptionKey;
    }

    @Data
    public static class RateLimit {
        private final Login login = new Login();
        private final Api   api   = new Api();

        @Data
        public static class Login {
            private int capacity = 10;
            private int refillTokens = 10;
            private int refillDurationSeconds = 60;
        }

        @Data
        public static class Api {
            private int capacity = 200;
            private int refillTokens = 200;
            private int refillDurationSeconds = 60;
        }
    }

    @Data
    public static class Cors {
        private String allowedOrigins = "http://localhost:5173";
        private String allowedMethods = "GET,POST,PUT,PATCH,DELETE,OPTIONS";
        private String allowedHeaders = "*";
        private boolean allowCredentials = true;
        private long maxAge = 3600;
    }

    @Data
    public static class Mail {
        private String from     = "noreply@suswagatam.io";
        private String fromName = "SuSwagatam Platform";
    }
}
