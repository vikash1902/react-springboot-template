package org.nic.ivfrt.suswagatam.controller;

import org.nic.ivfrt.suswagatam.dto.request.UserRequests.*;
import org.nic.ivfrt.suswagatam.dto.response.Responses.*;
import org.nic.ivfrt.suswagatam.entity.UserStatus;
import org.nic.ivfrt.suswagatam.exception.BusinessException;
import org.nic.ivfrt.suswagatam.security.UserPrincipal;
import org.nic.ivfrt.suswagatam.service.UserService;
import org.nic.ivfrt.suswagatam.util.RequestUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@Tag(name = "Users", description = "User management CRUD, sessions, MFA, and roles")
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    // ── List / Get ────────────────────────────────────────────────────────────

    @Operation(summary = "List users with pagination, search, and status filter")
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<PageResponse<UserResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sort,
            @RequestParam(defaultValue = "desc") String dir
    ) {
        size = Math.min(size, 100);
        Pageable pageable = PageRequest.of(page, size,
                Sort.by("asc".equalsIgnoreCase(dir) ? Sort.Direction.ASC : Sort.Direction.DESC, sort));
        Page<UserResponse> result = userService.listUsers(search, status, pageable);
        return ResponseEntity.ok(new PageResponse<>(
                result.getContent(), result.getTotalElements(),
                result.getTotalPages(), result.getNumber(), result.getSize()));
    }

    @Operation(summary = "Get a single user by ID")
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER') or #id == authentication.principal.user.id")
    public ResponseEntity<UserResponse> get(@PathVariable UUID id) {
        return ResponseEntity.ok(userService.getUser(id));
    }

    // ── Create / Update / Delete ──────────────────────────────────────────────

    @Operation(summary = "Create a new user")
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> create(
            @Valid @RequestBody CreateUserRequest req,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        UserResponse created = userService.createUser(req,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.created(URI.create("/api/users/" + created.id())).body(created);
    }

    @Operation(summary = "Update user profile fields")
    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER') or #id == authentication.principal.user.id")
    public ResponseEntity<UserResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateUserRequest req,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(userService.updateUser(id, req,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq)));
    }

    @Operation(summary = "Change user status (ACTIVE / INACTIVE / SUSPENDED)")
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<UserResponse> setStatus(
            @PathVariable UUID id,
            @Valid @RequestBody SetStatusRequest req,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        UserStatus status;
        try {
            status = UserStatus.valueOf(req.status());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("INVALID_STATUS", "Invalid status value: " + req.status());
        }
        return ResponseEntity.ok(userService.setStatus(id, status,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq)));
    }

    @Operation(summary = "Assign roles to a user")
    @PutMapping("/{id}/roles")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> assignRoles(
            @PathVariable UUID id,
            @Valid @RequestBody AssignRolesRequest req,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(userService.assignRoles(id, req.roles(),
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq)));
    }

    @Operation(summary = "Delete a user permanently")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        userService.deleteUser(id,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Generate a temporary password for first-login scenarios")
    @PostMapping("/generate-temp-password")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TemporaryPasswordResponse> generateTemporaryPassword() {
        String tempPassword = userService.generateTemporaryPassword();
        return ResponseEntity.ok(new TemporaryPasswordResponse(tempPassword));
    }

    // ── Sessions ──────────────────────────────────────────────────────────────

    @Operation(summary = "List active sessions for a user")
    @GetMapping("/{id}/sessions")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER') or #id == authentication.principal.user.id")
    public ResponseEntity<List<SessionResponse>> getSessions(@PathVariable UUID id) {
        return ResponseEntity.ok(userService.getSessions(id));
    }

    @Operation(summary = "Revoke a specific session")
    @DeleteMapping("/{userId}/sessions/{sessionId}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER') or #userId == authentication.principal.user.id")
    public ResponseEntity<Void> revokeSession(
            @PathVariable UUID userId,
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        userService.revokeSession(userId, sessionId,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Revoke all sessions for a user")
    @DeleteMapping("/{id}/sessions")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER') or #id == authentication.principal.user.id")
    public ResponseEntity<Void> revokeAllSessions(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        userService.revokeAllSessions(id,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.noContent().build();
    }

    // ── MFA ───────────────────────────────────────────────────────────────────

    @Operation(summary = "Initiate TOTP MFA setup — returns encrypted secret and QR code URL")
    @PostMapping("/{id}/mfa/setup")
    @PreAuthorize("#id == authentication.principal.user.id")
    public ResponseEntity<MfaSetupResponse> setupMfa(@PathVariable UUID id) {
        return ResponseEntity.ok(userService.setupMfa(id));
    }

    @Operation(summary = "Confirm MFA setup by verifying first TOTP code")
    @PostMapping("/{id}/mfa/confirm")
    @PreAuthorize("#id == authentication.principal.user.id")
    public ResponseEntity<MessageResponse> confirmMfa(
            @PathVariable UUID id,
            @Valid @RequestBody ConfirmMfaRequest req,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        userService.confirmMfa(id, req.code(),
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.ok(new MessageResponse("MFA enabled successfully. Store your backup codes securely."));
    }

    @Operation(summary = "Disable MFA — requires current password confirmation")
    @DeleteMapping("/{id}/mfa")
    @PreAuthorize("#id == authentication.principal.user.id or hasRole('ADMIN')")
    public ResponseEntity<MessageResponse> disableMfa(
            @PathVariable UUID id,
            @RequestBody(required = false) DisableMfaRequest req,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        userService.disableMfa(id,
                req != null ? req.currentPassword() : null,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.ok(new MessageResponse("MFA has been disabled."));
    }

    // ── IP-Based Access Restrictions (Admin only) ─────────────────────────────

    @Operation(summary = "List allowed IP addresses for a user (admin only)")
    @GetMapping("/{id}/allowed-ips")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AllowedIpResponse>> getAllowedIps(@PathVariable UUID id) {
        return ResponseEntity.ok(userService.getAllowedIps(id));
    }

    @Operation(summary = "Add an allowed IP address to user's whitelist (admin only, max 5)")
    @PostMapping("/{id}/allowed-ips")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AllowedIpResponse> addAllowedIp(
            @PathVariable UUID id,
            @Valid @RequestBody AddAllowedIpRequest req,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        AllowedIpResponse response = userService.addAllowedIp(id, req,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.status(201).body(response);
    }

    @Operation(summary = "Update an allowed IP (enable/disable or change description, admin only)")
    @PatchMapping("/{id}/allowed-ips/{ipId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AllowedIpResponse> updateAllowedIp(
            @PathVariable UUID id,
            @PathVariable UUID ipId,
            @Valid @RequestBody UpdateAllowedIpRequest req,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        AllowedIpResponse response = userService.updateAllowedIp(id, ipId, req,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Remove an allowed IP from user's whitelist (admin only)")
    @DeleteMapping("/{id}/allowed-ips/{ipId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> removeAllowedIp(
            @PathVariable UUID id,
            @PathVariable UUID ipId,
            @AuthenticationPrincipal UserPrincipal p,
            HttpServletRequest httpReq
    ) {
        userService.removeAllowedIp(id, ipId,
                p.getUser().getId(), p.getUsername(), RequestUtil.extractIp(httpReq));
        return ResponseEntity.noContent().build();
    }
}
