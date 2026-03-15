---
phase: 01-foundation
plan: 01
subsystem: auth
tags: [nextauth, drizzle, neon, aes-256-gcm, totp, mfa, oauth, security-headers]

# Dependency graph
requires: []
provides:
  - "Auth.js v5 with Google + Apple OAuth and database sessions"
  - "Drizzle ORM schema: users, accounts, sessions tables"
  - "AES-256-GCM encryption utilities (encrypt/decrypt)"
  - "MFA TOTP scaffold (generate, verify, QR code)"
  - "Security headers middleware (HSTS, CSP, X-Frame-Options)"
  - "Vitest test infrastructure with path aliases"
affects: [02-data-layer, 03-ai-features, 04-financial-tools]

# Tech tracking
tech-stack:
  added: [next@16, next-auth@5-beta, drizzle-orm, "@neondatabase/serverless", otpauth, qrcode, vitest, "@testing-library/react"]
  patterns: [modular-features-architecture, drizzle-adapter-auth, aes-256-gcm-encryption, totp-mfa]

key-files:
  created:
    - finally/src/shared/db/schema/auth.ts
    - finally/src/shared/db/index.ts
    - finally/src/features/auth/lib/auth.ts
    - finally/src/features/auth/lib/mfa.ts
    - finally/src/shared/lib/encryption.ts
    - finally/src/middleware.ts
    - finally/src/app/api/auth/[...nextauth]/route.ts
    - finally/drizzle.config.ts
    - finally/vitest.config.ts
    - finally/.env.example
  modified: []

key-decisions:
  - "Used next-auth@beta (v5) for Edge-compatible Auth.js with Drizzle adapter"
  - "Database sessions (not JWT) for 30-day persistence with server-side revocation"
  - "AES-256-GCM with random IV per encryption for authenticated encryption"
  - "TOTP MFA with otpauth library and 1-step window tolerance"
  - "Mocked NextAuth in vitest tests due to next/server ESM resolution in jsdom"

patterns-established:
  - "Feature modules at src/features/ with lib/ subdirectory for core logic"
  - "Shared infrastructure at src/shared/ (db, lib)"
  - "Tests mirror src structure at tests/"
  - "Security headers applied via Next.js middleware on all routes"

requirements-completed: [AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05]

# Metrics
duration: 5min
completed: 2026-03-15
---

# Phase 1 Plan 1: Foundation Scaffold Summary

**Next.js 16 project with Auth.js v5 OAuth (Google + Apple), Drizzle ORM on Neon, AES-256-GCM encryption, TOTP MFA, and security headers -- 18 tests passing**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-15T17:55:32Z
- **Completed:** 2026-03-15T18:00:41Z
- **Tasks:** 2
- **Files modified:** 15

## Accomplishments
- Next.js 16 project scaffolded with App Router, TypeScript, Tailwind CSS
- Auth.js v5 configured with Google + Apple OAuth providers, Drizzle adapter, 30-day database sessions
- Drizzle ORM schema: users (with mfaSecret/mfaEnabled), accounts, sessions tables
- AES-256-GCM encryption with random IV, auth tag verification, tamper detection
- MFA TOTP scaffold: secret generation, code verification, QR data URL generation
- Security headers middleware: HSTS, X-Frame-Options, X-Content-Type-Options, CSP, Referrer-Policy
- Vitest infrastructure with jsdom, path aliases, 18 tests all passing

## Task Commits

Each task was committed atomically (TDD: test then feat):

1. **Task 1: Project scaffold, DB, Auth.js, middleware**
   - `80868be` (test) - failing tests for schema, auth config, security headers
   - `3691f95` (feat) - scaffold Next.js with Drizzle ORM, Auth.js v5, security middleware
2. **Task 2: AES-256-GCM encryption and MFA TOTP**
   - `5beebb0` (test) - failing tests for encryption and MFA TOTP
   - `4d068e4` (feat) - implement encryption utilities and MFA scaffold

## Files Created/Modified
- `finally/src/shared/db/schema/auth.ts` - Users, accounts, sessions tables for Auth.js Drizzle adapter
- `finally/src/shared/db/index.ts` - Drizzle ORM client connected to Neon via HTTP driver
- `finally/src/features/auth/lib/auth.ts` - Auth.js v5 config with Google + Apple OAuth, database sessions
- `finally/src/features/auth/lib/mfa.ts` - TOTP MFA: generate secret, verify code, QR data URL
- `finally/src/shared/lib/encryption.ts` - AES-256-GCM encrypt/decrypt with random IV
- `finally/src/middleware.ts` - Security headers on all responses
- `finally/src/app/api/auth/[...nextauth]/route.ts` - Auth.js route handler
- `finally/drizzle.config.ts` - Drizzle Kit config pointing to Neon
- `finally/vitest.config.ts` - Vitest config with jsdom and path aliases
- `finally/.env.example` - All required environment variables documented
- `finally/tests/shared/schema.test.ts` - Schema table export and column tests
- `finally/tests/auth/auth-config.test.ts` - Auth module export tests
- `finally/tests/shared/middleware.test.ts` - Security header tests
- `finally/tests/shared/encryption.test.ts` - Encryption roundtrip and tamper tests
- `finally/tests/auth/mfa.test.ts` - MFA generation and verification tests

## Decisions Made
- Used next-auth@beta (v5) for native Auth.js support with Drizzle adapter -- Edge-compatible, supports database sessions
- Chose database sessions over JWT for server-side revocation capability and 30-day persistence
- AES-256-GCM with random 12-byte IV per encryption call ensures unique ciphertexts
- Mocked NextAuth in vitest tests because next-auth imports next/server which has ESM resolution issues in jsdom environment
- Used otpauth library for TOTP (standards-compliant RFC 6238) with 1-step window tolerance

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed .gitignore to allow .env.example commit**
- **Found during:** Task 1
- **Issue:** Default Next.js .gitignore blocks all `.env*` files including `.env.example`
- **Fix:** Changed pattern to only block `.env*.local`, `.env.development`, `.env.production`
- **Files modified:** finally/.gitignore
- **Committed in:** 3691f95

**2. [Rule 1 - Bug] Mocked NextAuth in auth-config tests**
- **Found during:** Task 1 GREEN phase
- **Issue:** next-auth imports next/server which fails ESM resolution in vitest jsdom environment
- **Fix:** Added vi.mock for next-auth, @auth/drizzle-adapter, and @/shared/db
- **Files modified:** finally/tests/auth/auth-config.test.ts
- **Committed in:** 3691f95

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug)
**Impact on plan:** Both fixes necessary for correct testing. No scope creep.

## Issues Encountered
None beyond the auto-fixed deviations above.

## User Setup Required

External services require manual configuration before the app can fully function:

**Neon Postgres:**
1. Create a project at console.neon.tech
2. Copy connection string to `DATABASE_URL` in `.env.local`
3. Run `npx drizzle-kit push` to create tables

**Google OAuth:**
1. Create OAuth 2.0 credentials at Google Cloud Console
2. Set redirect URI: `http://localhost:3000/api/auth/callback/google`
3. Copy Client ID and Secret to `.env.local`

**Apple OAuth:**
1. Create Service ID at Apple Developer Portal with Sign In with Apple
2. Configure return URL: `http://localhost:3000/api/auth/callback/apple`
3. Generate JWT secret and add to `.env.local`

**Auth Secret:**
- Run `npx auth secret` and add to `.env.local`

**Encryption Key:**
- Run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and add to `.env.local`

## Next Phase Readiness
- Auth foundation complete -- Google + Apple OAuth, database sessions, encryption, MFA scaffold
- Database schema ready for extension (new tables can reference users)
- Encryption utilities available for sensitive data storage
- MFA scaffold ready for UI integration in future plans
- Vitest infrastructure ready for all future testing

## Self-Check: PASSED

All 11 key files verified present. All 4 task commits verified in git log.

---
*Phase: 01-foundation*
*Completed: 2026-03-15*
