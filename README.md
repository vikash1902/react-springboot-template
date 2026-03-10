# SuSwagatam — Admin Console

A production-ready full-stack user management system built with **Spring Boot 3.2 + React 19**.

---

## Tech Stack

### Backend
| Layer | Technology |
|---|---|
| Runtime | Java 21, Spring Boot 3.2 |
| Security | Spring Security, JWT (JJWT 0.12), TOTP (dev.samstevens.totp) |
| Database | PostgreSQL 16, Liquibase migrations, JPA/Hibernate |
| Cache | Redis (sessions, rate limiting, MFA pending tokens) |
| Encryption | AES-256-GCM (TOTP secrets), BCrypt 12 rounds (passwords) |
| API Docs | SpringDoc OpenAPI 3 / Swagger UI |

### Frontend
| Layer | Technology |
|---|---|
| Framework | React 19.1 + TypeScript 5.8 (strict) |
| UI | MUI v7.3.8 (Grid2, slotProps API) |
| Routing | React Router 7 (Data Router) |
| State | Zustand 5 (auth + appearance) |
| Server State | TanStack Query v5 |
| Forms | React Hook Form + Zod |
| Charts | Recharts 2 |
| Animations | Framer Motion 12 |
| QR Code | qrcode (client-side, no server round-trip) |

---

## Features

### Authentication & MFA
- ✅ JWT access tokens (15 min) + refresh tokens (7 days, rotated)
- ✅ **TOTP MFA** — Google Authenticator / Authy / 1Password compatible
- ✅ **QR code setup wizard** — 3-step guided MFA enrollment
- ✅ **8 backup recovery codes** — hashed at rest, single-use
- ✅ **Backup code login** — `/auth/mfa/backup` endpoint
- ✅ Rate-limited MFA attempts (5 attempts / 10 min per user)
- ✅ Account lockout (5 failures → 30-min lock, with countdown)
- ✅ Password complexity enforcement (12+ chars, uppercase, number, symbol)
- ✅ Password reuse prevention
- ✅ MFA disable requires current password confirmation

### Security Hardening
- ✅ **AES-256-GCM** encryption for TOTP secrets at rest
- ✅ **SHA-256** hashing for backup codes at rest
- ✅ Refresh token hashing (SHA-256) — raw tokens never stored
- ✅ Bucket4j rate limiting on login + API endpoints
- ✅ CSRF protection via SameSite cookies + CORS
- ✅ XSS prevention via React escaping + CSP headers
- ✅ Secure password reset (15-min expiry, single-use tokens)
- ✅ No username enumeration (uniform error messages)
- ✅ Audit logging for all auth events (no PII in logs)
- ✅ Database indexes on all hot-path query columns

### User Management
- ✅ RBAC with Admin / Manager / User roles
- ✅ User CRUD with soft-delete alternative (status management)
- ✅ Session management with per-session revocation
- ✅ Paginated user list with search and status filter
- ✅ Real-time password strength meter with requirements checklist

### UI/UX
- ✅ **Split-screen login** with animated geometry background
- ✅ **OTP digit boxes** with auto-advance and clipboard paste
- ✅ **Inline backup code flow** during MFA login
- ✅ MFA management card on Profile page (enable/disable/re-setup)
- ✅ Security score bar on profile
- ✅ 10 accent color presets + dark/light mode
- ✅ 6 font families, 3 font sizes, 3 corner styles
- ✅ Sidebar collapse with animated labels
- ✅ Page transitions with Framer Motion

---

## Quick Start

### Prerequisites
- Java 21+, Docker & Docker Compose

### Option 1: Full Production Build (UI + Backend in Single JAR)
```bash
# 1. Start database and cache services
docker compose -f docker-compose.dev.yml up -d

# 2. Build frontend + backend JAR with UI included
cd frontend
npm install
npm run build:full

# 3. Set secrets (edit .env or export)
# PowerShell:
$env:JWT_SECRET = (openssl rand -base64 64)
$env:MFA_ENCRYPTION_KEY = (openssl rand -base64 32)

# 4. Run the JAR
java -jar backend/target/su-swagatam-backend-2.0.0.jar --server.port=9090

# 5. Open browser → http://localhost:9090
```

### Option 2: Development (Separate Frontend & Backend)
```bash
# 1. Start services
docker compose -f docker-compose.dev.yml up -d

# 2. Run Backend (Hot Reload)
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"

# 3. Run Frontend (Dev Server)
cd frontend
npm install && npm run dev

# 4. Frontend: http://localhost:5173
#    API: http://localhost:8080/api
```

### Default Credentials
| Email | Password | Role |
|---|---|---|
| admin@acme.io | Admin@123456 | Admin |
| manager@acme.io | Admin@123456 | Manager |
| user@acme.io | Admin@123456 | User |

> ⚠️ Change all passwords and secrets before production deployment.

---

## MFA Setup Flow

1. Go to **Profile** → click **Enable Two-Factor Authentication**
2. Scan the QR code with Google Authenticator, Authy, or 1Password
3. Enter the 6-digit code to verify
4. **Save the 8 backup codes** (download or copy) — they're shown only once
5. On next login: enter TOTP code, or use a backup code if device unavailable

---

## Environment Variables

| Variable | Description | Required |
|---|---|---|
| `JWT_SECRET` | 256-bit signing key for JWTs | ✅ |
| `MFA_ENCRYPTION_KEY` | 32-byte Base64 AES-256 key for TOTP secrets | ✅ |
| `SPRING_DATASOURCE_URL` | PostgreSQL JDBC URL | ✅ |
| `SPRING_DATA_REDIS_HOST` | Redis hostname | ✅ |
| `MAIL_HOST` / `MAIL_PORT` | SMTP for password reset emails | Optional |

Generate keys:
```bash
JWT_SECRET=$(openssl rand -base64 64)
MFA_ENCRYPTION_KEY=$(openssl rand -base64 32)
```

---

## API Documentation

Swagger UI: `http://localhost:8080/api/swagger-ui.html`

### Key Endpoints
```
POST /api/auth/login              → {mfaRequired, mfaToken} or {accessToken, refreshToken}
POST /api/auth/mfa/verify         → {accessToken, refreshToken}   (TOTP code)
POST /api/auth/mfa/backup         → {accessToken, refreshToken}   (backup recovery code)
POST /api/auth/refresh            → rotated {accessToken, refreshToken}
POST /api/auth/logout             → revokes refresh token

POST /api/users/{id}/mfa/setup    → {secret, qrCodeUrl, backupCodes}
POST /api/users/{id}/mfa/confirm  → activates MFA after verifying first code
DELETE /api/users/{id}/mfa        → disables MFA (requires current password)
```
