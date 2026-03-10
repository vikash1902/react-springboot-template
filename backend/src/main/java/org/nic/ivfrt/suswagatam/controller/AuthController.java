package org.nic.ivfrt.suswagatam.controller;

import org.nic.ivfrt.suswagatam.dto.request.AuthRequests.*;
import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import org.nic.ivfrt.suswagatam.security.UserPrincipal;
import org.nic.ivfrt.suswagatam.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Auth", description = "Authentication — login, MFA, tokens, password management")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "Login with username/email and password")
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(authService.login(req, httpReq));
    }

    @Operation(summary = "Complete MFA login with TOTP code")
    @PostMapping("/mfa/verify")
    public ResponseEntity<AuthResponse> verifyMfa(
            @Valid @RequestBody MfaVerifyRequest req,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(authService.verifyMfa(req, httpReq));
    }

    @Operation(summary = "Complete MFA login with a backup recovery code")
    @PostMapping("/mfa/backup")
    public ResponseEntity<AuthResponse> verifyMfaBackup(
            @Valid @RequestBody MfaBackupRequest req,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(authService.verifyMfaWithBackupCode(req, httpReq));
    }

    @Operation(summary = "Refresh access token")
    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @Valid @RequestBody RefreshTokenRequest req,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(authService.refresh(req, httpReq));
    }

    @Operation(summary = "Logout and revoke refresh token")
    @PostMapping("/logout")
    public ResponseEntity<MessageResponse> logout(
            @RequestBody(required = false) RefreshTokenRequest req,
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest httpReq
    ) {
        if (principal != null) {
            authService.logout(req != null ? req.refreshToken() : null, principal.getUser(), httpReq);
        }
        return ResponseEntity.ok(new MessageResponse("Logged out successfully"));
    }

    @Operation(summary = "Request password reset email")
    @PostMapping("/forgot-password")
    public ResponseEntity<MessageResponse> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest req,
            HttpServletRequest httpReq
    ) {
        authService.forgotPassword(req, httpReq);
        return ResponseEntity.ok(new MessageResponse("If that email exists, a reset link has been sent."));
    }

    @Operation(summary = "Reset password using token from email")
    @PostMapping("/reset-password")
    public ResponseEntity<MessageResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest req
    ) {
        authService.resetPassword(req);
        return ResponseEntity.ok(new MessageResponse("Password reset successfully. Please log in."));
    }

    @Operation(summary = "Change password (authenticated)")
    @PostMapping("/change-password")
    public ResponseEntity<MessageResponse> changePassword(
            @Valid @RequestBody ChangePasswordRequest req,
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest httpReq
    ) {
        authService.changePassword(req, principal.getUser(), httpReq);
        return ResponseEntity.ok(new MessageResponse("Password changed successfully."));
    }

    @Operation(summary = "Get current authenticated user")
    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(principal.getUserResponse());
    }
}
