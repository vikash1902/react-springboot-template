package org.nic.ivfrt.suswagatam.exception;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;

    public ApiException(String message, HttpStatus status, String errorCode) {
        super(message);
        this.status    = status;
        this.errorCode = errorCode;
    }

    public HttpStatus getStatus()    { return status; }
    public String getErrorCode()     { return errorCode; }

    // ── Subtypes ──────────────────────────────────────────────────────────────

    public static class ResourceNotFoundException extends ApiException {
        public ResourceNotFoundException(String resource, Object id) {
            super(resource + " not found with id: " + id, HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND");
        }
    }

    public static class DuplicateResourceException extends ApiException {
        public DuplicateResourceException(String message) {
            super(message, HttpStatus.CONFLICT, "DUPLICATE_RESOURCE");
        }
    }

    public static class AuthenticationFailedException extends ApiException {
        public AuthenticationFailedException(String message) {
            super(message, HttpStatus.UNAUTHORIZED, "AUTHENTICATION_FAILED");
        }
    }

    public static class AccountLockedException extends ApiException {
        public AccountLockedException(String message) {
            super(message, HttpStatus.LOCKED, "ACCOUNT_LOCKED");
        }
    }

    public static class TokenExpiredException extends ApiException {
        public TokenExpiredException(String message) {
            super(message, HttpStatus.UNAUTHORIZED, "TOKEN_EXPIRED");
        }
    }

    public static class InvalidTokenException extends ApiException {
        public InvalidTokenException(String message) {
            super(message, HttpStatus.UNAUTHORIZED, "INVALID_TOKEN");
        }
    }

    public static class MfaRequiredException extends ApiException {
        private final String mfaToken;

        public MfaRequiredException(String mfaToken) {
            super("MFA verification required", HttpStatus.ACCEPTED, "MFA_REQUIRED");
            this.mfaToken = mfaToken;
        }

        public String getMfaToken() { return mfaToken; }
    }

    public static class ForbiddenException extends ApiException {
        public ForbiddenException(String message) {
            super(message, HttpStatus.FORBIDDEN, "FORBIDDEN");
        }
    }

    public static class BadRequestException extends ApiException {
        public BadRequestException(String message) {
            super(message, HttpStatus.BAD_REQUEST, "BAD_REQUEST");
        }
    }

    public static class UserNotActiveException extends ApiException {
        public UserNotActiveException() {
            super("User account is not active", HttpStatus.FORBIDDEN, "ACCOUNT_NOT_ACTIVE");
        }
    }
}
