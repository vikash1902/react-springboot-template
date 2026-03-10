package org.nic.ivfrt.suswagatam.dto.request;

import jakarta.validation.constraints.*;

public final class AuthRequests {

    public record LoginRequest(
            @NotBlank(message = "Email or username is required")
            String usernameOrEmail,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record MfaVerifyRequest(
            @NotBlank(message = "MFA session token is required")
            String mfaToken,

            @NotBlank(message = "Verification code is required")
            @Size(min = 6, max = 6, message = "Code must be exactly 6 digits")
            String code
    ) {}

    /** Use a backup recovery code instead of TOTP */
    public record MfaBackupRequest(
            @NotBlank(message = "MFA session token is required")
            String mfaToken,

            @NotBlank(message = "Backup code is required")
            String backupCode
    ) {}

    public record RefreshTokenRequest(
            @NotBlank String refreshToken
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank @Email(message = "Valid email address required")
            String email
    ) {}

    public record ResetPasswordRequest(
            @NotBlank String token,

            @NotBlank
            @Size(min = 12, message = "Password must be at least 12 characters")
            @Pattern(
                regexp = "^(?=.*[A-Z])(?=.*\\d)(?=.*[^a-zA-Z0-9]).*$",
                message = "Password must include uppercase letter, number, and special character"
            )
            String newPassword
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,

            @NotBlank
            @Size(min = 12, message = "Password must be at least 12 characters")
            @Pattern(
                regexp = "^(?=.*[A-Z])(?=.*\\d)(?=.*[^a-zA-Z0-9]).*$",
                message = "Password must include uppercase letter, number, and special character"
            )
            String newPassword
    ) {}
}
