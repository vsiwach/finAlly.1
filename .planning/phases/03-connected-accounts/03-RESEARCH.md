# Phase 3: Connected Accounts - Research

**Researched:** 2026-03-16
**Domain:** Plaid financial data integration (Link, transactions, webhooks)
**Confidence:** HIGH

## Summary

Phase 3 integrates Plaid to let users connect bank accounts and view unified financial data. The stack is well-established: `plaid` (Node SDK v41.x) for server-side API calls, `react-plaid-link` for the client-side Link modal, and Drizzle ORM for persisting Items, accounts, and transactions in Neon Postgres. The `/transactions/sync` cursor-based endpoint is the modern approach (replaces legacy `/transactions/get`) and pairs with `SYNC_UPDATES_AVAILABLE` webhooks for incremental updates.

The critical security requirement is that Plaid access tokens must be encrypted with AES-256-GCM before storage (AUTH-05 from Phase 1). The existing `encrypt()`/`decrypt()` utilities in `src/shared/lib/encryption.ts` handle this directly. Webhook verification uses JWT/JWK (ES256 algorithm) via the `jose` library. The Plaid Development environment was decommissioned in June 2024 -- use Sandbox for testing and Production for real data.

**Primary recommendation:** Use `plaid` v41.x + `react-plaid-link` v3.x. Build a `src/features/accounts/` module following the existing modular architecture. Use `/transactions/sync` with cursor-based pagination exclusively -- never use the legacy `/transactions/get`.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PLAID-01 | User can connect bank accounts via Plaid Link with clear data access explanation | react-plaid-link usePlaidLink hook + /link/token/create with products: ['transactions'] + consent UI |
| PLAID-02 | User can see all connected account balances grouped by institution and account type | /accounts/get returns balances with type/subtype; schema groups by institution_id |
| PLAID-03 | User can view and search categorized transaction history across all connected accounts | /transactions/sync with personal_finance_category; full-text search via SQL ILIKE on merchant_name/name |
| PLAID-04 | System handles Plaid webhook events for transaction updates and item health changes | SYNC_UPDATES_AVAILABLE + ITEM: ERROR/PENDING_EXPIRATION webhooks via Next.js API route |
| PLAID-05 | User can disconnect any linked account and delete associated data | /item/remove API + cascade delete on plaidItems table |
| PLAID-06 | System handles Plaid re-authentication gracefully when banks force token refresh | ITEM_LOGIN_REQUIRED detection + Link update mode via access_token in /link/token/create |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| plaid | 41.x | Server-side Plaid API client | Official SDK, auto-generated from OpenAPI spec, monthly updates |
| react-plaid-link | 3.x | Plaid Link React component | Official React bindings, usePlaidLink hook for App Router compatibility |
| jose | 5.x | JWT verification for webhooks | Zero-dependency, Web Crypto API based, Plaid's recommended JWT library |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| secure-compare | latest | Constant-time string comparison | Webhook body hash verification to prevent timing attacks |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| /transactions/sync | /transactions/get (legacy) | sync is cursor-based, incremental, recommended by Plaid; get is deprecated |
| jose | jsonwebtoken | jose is zero-dependency, supports Web Crypto; jsonwebtoken is older, heavier |

**Installation:**
```bash
npm install plaid react-plaid-link jose secure-compare
```

## Architecture Patterns

### Recommended Project Structure
```
src/features/accounts/
  lib/
    plaid-client.ts        # Singleton PlaidApi client configuration
    plaid-link.ts          # Link token creation + public token exchange
    plaid-sync.ts          # Transaction sync with cursor management
    plaid-webhooks.ts      # Webhook verification + dispatch
  components/
    PlaidLinkButton.tsx    # "use client" component wrapping usePlaidLink
    AccountsList.tsx       # Grouped account balances display
    TransactionList.tsx    # Searchable/filterable transaction table
    ReauthBanner.tsx       # Banner when Item needs re-authentication
  hooks/
    usePlaidLink.ts        # Client hook managing link token fetch + open
src/shared/db/schema/
    plaid.ts               # plaidItems, plaidAccounts, plaidTransactions tables
src/app/
  api/plaid/
    link-token/route.ts    # POST: create link token
    exchange/route.ts      # POST: exchange public token
    webhooks/route.ts      # POST: receive Plaid webhooks
  (auth)/dashboard/
    accounts/page.tsx      # Accounts overview page
    transactions/page.tsx  # Transaction history page
```

### Pattern 1: Plaid Client Singleton
**What:** Single PlaidApi instance configured once, imported everywhere server-side
**When to use:** Every server-side Plaid API call
**Example:**
```typescript
// src/features/accounts/lib/plaid-client.ts
import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';

const configuration = new Configuration({
  basePath: process.env.PLAID_ENV === 'production'
    ? PlaidEnvironments.production
    : PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID!,
      'PLAID-SECRET': process.env.PLAID_SECRET!,
    },
  },
});

export const plaidClient = new PlaidApi(configuration);
```

### Pattern 2: Link Token Creation (Server) + usePlaidLink (Client)
**What:** Server creates short-lived link token, client opens Plaid Link modal
**When to use:** Connecting a new bank account or re-authenticating
**Example:**
```typescript
// Server: API route
import { plaidClient } from '@/features/accounts/lib/plaid-client';
import { Products, CountryCode } from 'plaid';

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const response = await plaidClient.linkTokenCreate({
    user: { client_user_id: session.user.id },
    client_name: 'FinAlly',
    products: [Products.Transactions],
    country_codes: [CountryCode.Us],
    language: 'en',
    webhook: `${process.env.NEXT_PUBLIC_APP_URL}/api/plaid/webhooks`,
  });

  return Response.json({ link_token: response.data.link_token });
}
```

```typescript
// Client: "use client" component
'use client';
import { usePlaidLink } from 'react-plaid-link';
import { useState, useEffect, useCallback } from 'react';

export function PlaidLinkButton() {
  const [linkToken, setLinkToken] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/plaid/link-token', { method: 'POST' })
      .then(r => r.json())
      .then(data => setLinkToken(data.link_token));
  }, []);

  const onSuccess = useCallback(async (publicToken: string, metadata: any) => {
    await fetch('/api/plaid/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ public_token: publicToken, institution: metadata.institution }),
    });
    // Refresh accounts list
  }, []);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess,
  });

  return (
    <button onClick={() => open()} disabled={!ready}>
      Connect Bank Account
    </button>
  );
}
```

### Pattern 3: Cursor-Based Transaction Sync
**What:** Use /transactions/sync with stored cursor for incremental updates
**When to use:** Initial load and all subsequent transaction fetches
**Example:**
```typescript
// src/features/accounts/lib/plaid-sync.ts
export async function syncTransactions(accessToken: string, itemId: string) {
  const decryptedToken = decrypt(accessToken);
  let cursor = await getCursorForItem(itemId); // from DB
  let hasMore = true;

  while (hasMore) {
    const response = await plaidClient.transactionsSync({
      access_token: decryptedToken,
      cursor: cursor || undefined,
      count: 500,
    });

    const { added, modified, removed, next_cursor, has_more } = response.data;

    // Batch upsert added/modified, delete removed
    await upsertTransactions(itemId, added, modified);
    await deleteTransactions(removed.map(t => t.transaction_id));
    await updateCursor(itemId, next_cursor);

    cursor = next_cursor;
    hasMore = has_more;
  }
}
```

### Pattern 4: Webhook Verification + Dispatch
**What:** Verify JWT signature, then route to handler by webhook_type/webhook_code
**When to use:** Every incoming Plaid webhook
**Example:**
```typescript
// src/features/accounts/lib/plaid-webhooks.ts
import { importJWK, jwtVerify } from 'jose';
import { createHash } from 'crypto';
import compare from 'secure-compare';
import { plaidClient } from './plaid-client';

export async function verifyPlaidWebhook(body: string, plaidVerification: string) {
  // 1. Decode header to get kid
  const [headerB64] = plaidVerification.split('.');
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString());
  if (header.alg !== 'ES256') throw new Error('Invalid algorithm');

  // 2. Fetch verification key
  const keyResponse = await plaidClient.webhookVerificationKeyGet({ key_id: header.kid });
  const key = await importJWK(keyResponse.data.key);

  // 3. Verify JWT (includes 5-minute maxTokenAge)
  const { payload } = await jwtVerify(plaidVerification, key, { maxTokenAge: '5 min' });

  // 4. Verify body hash
  const bodyHash = createHash('sha256').update(body).digest('hex');
  if (!compare(bodyHash, payload.request_body_sha256 as string)) {
    throw new Error('Body hash mismatch');
  }

  return true;
}
```

### Pattern 5: Update Mode for Re-authentication
**What:** Detect ITEM_LOGIN_REQUIRED, show banner, launch Link in update mode
**When to use:** When a bank forces credential refresh
**Example:**
```typescript
// Server: create update-mode link token
const response = await plaidClient.linkTokenCreate({
  user: { client_user_id: userId },
  client_name: 'FinAlly',
  country_codes: [CountryCode.Us],
  language: 'en',
  access_token: decrypt(item.encryptedAccessToken), // existing Item
  // NO products array for update mode
});
```

### Anti-Patterns to Avoid
- **Storing access tokens in plaintext:** AUTH-05 requires AES-256-GCM encryption. Use `encrypt()` before DB write, `decrypt()` before API call.
- **Using /transactions/get:** Legacy endpoint. Always use /transactions/sync with cursor.
- **Polling for transactions:** Use webhooks (SYNC_UPDATES_AVAILABLE) instead of scheduled polling.
- **Skipping webhook verification:** Always verify JWT signature + body hash. Never trust unverified webhooks.
- **Decrypting tokens on the client:** Access tokens must never leave the server. All Plaid API calls are server-side only.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Bank account linking UI | Custom bank selection/credential forms | Plaid Link (react-plaid-link) | PCI compliance, bank coverage, credential handling, OAuth flows |
| Transaction categorization | ML-based category classifier | Plaid's `personal_finance_category` field | 100+ categories, continuously improved, included free |
| JWT/JWK verification | Manual JWT parsing and signature verification | `jose` library | Cryptographic correctness, timing attack prevention, JWK support |
| Account balance refresh | Custom polling scheduler | Plaid webhooks + /accounts/get on demand | Plaid controls refresh cadence; polling wastes API calls |
| Bank logo/branding | Scraping bank websites for logos | Plaid institution metadata (logo, colors) from /institutions/get_by_id | Always current, covers 12,000+ institutions |

**Key insight:** Plaid handles the hard parts (bank connections, credential management, data normalization, OAuth). Your job is to store the data securely, display it clearly, and handle webhook events reliably.

## Common Pitfalls

### Pitfall 1: Access Token Leakage
**What goes wrong:** Access tokens appear in client-side code, logs, or error messages
**Why it happens:** Developers pass tokens through API responses or log full request objects
**How to avoid:** Encrypt before storage, decrypt only in server-side Plaid API calls, never include in API responses to client, strip from error logs
**Warning signs:** Access token format (`access-sandbox-*` or `access-production-*`) appearing anywhere in client bundle or logs

### Pitfall 2: Cursor Corruption in Transaction Sync
**What goes wrong:** Transactions are duplicated or missed after a failed sync
**Why it happens:** Cursor is updated before all transactions in a page are persisted
**How to avoid:** Only update cursor AFTER successfully persisting all added/modified/removed transactions in a page. If pagination fails mid-way, restart from the cursor saved before the failing page (not the failed page's next_cursor)
**Warning signs:** Duplicate transaction_ids in DB, transaction counts don't match Plaid dashboard

### Pitfall 3: Webhook Endpoint Not Accessible
**What goes wrong:** Plaid can't deliver webhooks to localhost or Vercel preview URLs
**Why it happens:** Webhook URL must be publicly accessible; localhost doesn't work
**How to avoid:** Use ngrok or similar tunnel for local dev. In production, use a stable URL. Register webhook URL in /link/token/create
**Warning signs:** No webhooks received after linking; transaction data never updates

### Pitfall 4: Missing Re-authentication Handling
**What goes wrong:** User's connected account silently stops updating; stale data displayed
**Why it happens:** Bank forces credential refresh, ITEM_LOGIN_REQUIRED fires but app doesn't handle it
**How to avoid:** Store item error state in DB. Show prominent re-auth banner on dashboard. Implement Link update mode flow
**Warning signs:** `last_synced_at` for an item hasn't updated in days; item has error status in DB

### Pitfall 5: Race Conditions in Webhook Processing
**What goes wrong:** Multiple SYNC_UPDATES_AVAILABLE webhooks fire simultaneously; parallel syncs corrupt cursor
**Why it happens:** Plaid may fire multiple webhooks close together
**How to avoid:** Use a per-item mutex/lock (e.g., `pg_advisory_lock` or a simple `syncing` boolean flag on the item row). Skip sync if already in progress
**Warning signs:** Duplicate transactions, cursor jumps backward

### Pitfall 6: Sandbox vs Production Data Differences
**What goes wrong:** App works in Sandbox but breaks with real bank data
**Why it happens:** Sandbox data is clean and predictable; real data has nulls, unexpected subtypes, very long merchant names, non-USD currencies
**How to avoid:** Treat every Plaid field as potentially null/missing. Use TypeScript strict mode. Test with multiple Sandbox institutions (not just "First Platypus Bank")
**Warning signs:** Runtime errors on production after flawless Sandbox testing

## Database Schema Design

### Recommended Tables
```sql
-- Plaid Items (one per bank connection per user)
plaidItems:
  id              text PK (UUID)
  userId          text FK -> users.id (CASCADE)
  plaidItemId     text UNIQUE NOT NULL  -- Plaid's item_id
  accessToken     text NOT NULL          -- AES-256-GCM encrypted
  institutionId   text
  institutionName text
  status          text DEFAULT 'active'  -- active | login_required | error
  syncCursor      text                   -- /transactions/sync cursor
  lastSyncedAt    timestamp
  consentExpiresAt timestamp
  createdAt       timestamp DEFAULT now()
  updatedAt       timestamp DEFAULT now()

-- Plaid Accounts (multiple per Item)
plaidAccounts:
  id              text PK (UUID)
  plaidItemId     text FK -> plaidItems.id (CASCADE)
  plaidAccountId  text UNIQUE NOT NULL   -- Plaid's account_id
  name            text
  officialName    text
  type            text NOT NULL          -- depository, credit, loan, investment
  subtype         text                   -- checking, savings, credit card, etc.
  mask            text                   -- last 4 digits
  currentBalance  real
  availableBalance real
  creditLimit     real
  isoCurrencyCode text DEFAULT 'USD'
  lastUpdatedAt   timestamp
  createdAt       timestamp DEFAULT now()

-- Plaid Transactions
plaidTransactions:
  id                  text PK (UUID)
  plaidAccountId      text FK -> plaidAccounts.id (CASCADE)
  plaidTransactionId  text UNIQUE NOT NULL
  amount              real NOT NULL          -- positive = outflow
  date                text NOT NULL          -- YYYY-MM-DD
  name                text                   -- merchant name or description
  merchantName        text
  categoryPrimary     text                   -- personal_finance_category.primary
  categoryDetailed    text                   -- personal_finance_category.detailed
  pending             integer DEFAULT 0      -- boolean
  paymentChannel      text                   -- online, in store, other
  authorizedDate      text
  logoUrl             text
  createdAt           timestamp DEFAULT now()

-- Indexes: plaidAccountId, date, categoryPrimary, merchantName
```

### Key Schema Decisions
- **plaidItems.accessToken encrypted:** Uses existing `encrypt()`/`decrypt()` from `src/shared/lib/encryption.ts`
- **plaidItems.syncCursor:** Stores last successful /transactions/sync cursor per item
- **plaidItems.status:** Tracks ITEM_LOGIN_REQUIRED for re-auth banner display
- **CASCADE deletes:** Removing an item cascades to accounts and transactions (PLAID-05)
- **plaidTransactions.amount as real:** Matches Plaid's number type; display formatting in UI layer

## Code Examples

### Public Token Exchange + Initial Sync
```typescript
// POST /api/plaid/exchange
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { public_token, institution } = await req.json();

  // 1. Exchange public token for access token
  const exchangeResponse = await plaidClient.itemPublicTokenExchange({
    public_token,
  });
  const { access_token, item_id } = exchangeResponse.data;

  // 2. Encrypt access token before storage (AUTH-05)
  const encryptedToken = encrypt(access_token);

  // 3. Store Item
  const [item] = await db.insert(plaidItems).values({
    userId: session.user.id,
    plaidItemId: item_id,
    accessToken: encryptedToken,
    institutionId: institution.institution_id,
    institutionName: institution.name,
  }).returning();

  // 4. Fetch and store accounts
  const accountsResponse = await plaidClient.accountsGet({ access_token });
  await db.insert(plaidAccounts).values(
    accountsResponse.data.accounts.map(a => ({
      plaidItemId: item.id,
      plaidAccountId: a.account_id,
      name: a.name,
      officialName: a.official_name,
      type: a.type,
      subtype: a.subtype ?? null,
      mask: a.mask,
      currentBalance: a.balances.current,
      availableBalance: a.balances.available,
      creditLimit: a.balances.limit,
      isoCurrencyCode: a.balances.iso_currency_code ?? 'USD',
    }))
  );

  // 5. Trigger initial transaction sync (async -- webhook will notify when ready)
  await syncTransactions(encryptedToken, item.id);

  return Response.json({ success: true });
}
```

### Webhook Handler Route
```typescript
// POST /api/plaid/webhooks
export async function POST(req: Request) {
  const body = await req.text();
  const plaidVerification = req.headers.get('plaid-verification');

  if (!plaidVerification) {
    return Response.json({ error: 'Missing verification' }, { status: 400 });
  }

  try {
    await verifyPlaidWebhook(body, plaidVerification);
  } catch {
    return Response.json({ error: 'Verification failed' }, { status: 401 });
  }

  const webhook = JSON.parse(body);
  const { webhook_type, webhook_code, item_id } = webhook;

  switch (webhook_type) {
    case 'TRANSACTIONS':
      if (webhook_code === 'SYNC_UPDATES_AVAILABLE') {
        const item = await getItemByPlaidId(item_id);
        if (item) await syncTransactions(item.accessToken, item.id);
      }
      break;
    case 'ITEM':
      if (webhook_code === 'ERROR' || webhook_code === 'PENDING_EXPIRATION') {
        await updateItemStatus(item_id, 'login_required');
      }
      if (webhook_code === 'LOGIN_REPAIRED') {
        await updateItemStatus(item_id, 'active');
      }
      break;
  }

  return Response.json({ received: true });
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| /transactions/get (poll-based) | /transactions/sync (cursor-based) | 2022+ | Incremental updates, no date range management, no deduplication needed |
| Development environment | Sandbox + Production only | June 2024 | Dev environment decommissioned; test in Sandbox, real data in Production |
| Custom category taxonomies | personal_finance_category v2 | 2023+ | Plaid provides standardized categories; use detailed + primary fields |
| Manual webhook signature check | JWT/JWK via jose library | Current | ES256 algorithm, 5-min replay window, body hash verification |

**Deprecated/outdated:**
- `/transactions/get`: Legacy endpoint. Use `/transactions/sync` exclusively
- Plaid Development environment: Decommissioned June 2024. Use Sandbox for testing
- `plaid-node` legacy package: Old package at `plaid-node-legacy` repo. Current is just `plaid` on npm

## Open Questions

1. **Plaid API keys for Development**
   - What we know: STATE.md notes "Plaid Development environment API keys needed before Phase 3"
   - What's unclear: Whether Sandbox keys are already available or need to be obtained
   - Recommendation: Sandbox keys are free and instant from dashboard.plaid.com. Create a Plaid account if not already done. Set PLAID_CLIENT_ID, PLAID_SECRET, PLAID_ENV=sandbox in .env.local

2. **Webhook URL in local development**
   - What we know: Plaid webhooks require a publicly accessible URL
   - What's unclear: Whether to use ngrok, Plaid Sandbox webhook tester, or skip webhooks in dev
   - Recommendation: Use ngrok for local webhook testing. For Sandbox, can also manually trigger sync after linking without relying on webhooks. Implement webhook handler but test it separately.

3. **SCORE-04 integration (well-being score from Plaid data)**
   - What we know: Phase 2 built checkupResults with source='assessment'. SCORE-04 requires continuous score updates from Plaid data
   - What's unclear: Exact algorithm for deriving well-being score from transaction/balance data
   - Recommendation: This is a Phase 2 dependency (already marked complete). After accounts are connected, create a scoring function that analyzes spending patterns, savings ratios, debt levels from Plaid data and writes checkupResults with source='plaid'. Exact scoring formula is implementation discretion.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 4.x |
| Config file | finally/vitest.config.ts |
| Quick run command | `cd finally && npx vitest run --reporter=verbose` |
| Full suite command | `cd finally && npx vitest run --reporter=verbose` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PLAID-01 | Link token creation + public token exchange | unit | `cd finally && npx vitest run tests/features/accounts/plaid-link.test.ts -x` | Wave 0 |
| PLAID-02 | Account balances grouped by institution/type | unit | `cd finally && npx vitest run tests/features/accounts/accounts-list.test.ts -x` | Wave 0 |
| PLAID-03 | Transaction sync + search/filter | unit | `cd finally && npx vitest run tests/features/accounts/plaid-sync.test.ts -x` | Wave 0 |
| PLAID-04 | Webhook verification + dispatch | unit | `cd finally && npx vitest run tests/features/accounts/plaid-webhooks.test.ts -x` | Wave 0 |
| PLAID-05 | Disconnect item + cascade delete | unit | `cd finally && npx vitest run tests/features/accounts/disconnect.test.ts -x` | Wave 0 |
| PLAID-06 | Re-auth detection + update mode link token | unit | `cd finally && npx vitest run tests/features/accounts/reauth.test.ts -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `cd finally && npx vitest run --reporter=verbose`
- **Per wave merge:** `cd finally && npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before /gsd:verify-work

### Wave 0 Gaps
- [ ] `tests/features/accounts/plaid-link.test.ts` -- covers PLAID-01 (mock PlaidApi, test token exchange)
- [ ] `tests/features/accounts/accounts-list.test.ts` -- covers PLAID-02 (grouping logic)
- [ ] `tests/features/accounts/plaid-sync.test.ts` -- covers PLAID-03 (cursor management, upsert/delete)
- [ ] `tests/features/accounts/plaid-webhooks.test.ts` -- covers PLAID-04 (JWT verification, dispatch)
- [ ] `tests/features/accounts/disconnect.test.ts` -- covers PLAID-05 (item removal)
- [ ] `tests/features/accounts/reauth.test.ts` -- covers PLAID-06 (status detection, update mode token)

All tests should mock PlaidApi calls (never hit real Plaid API in unit tests). Use vitest `vi.mock()` for the plaid client module.

## Sources

### Primary (HIGH confidence)
- [Plaid API - Transactions](https://plaid.com/docs/api/products/transactions/) - /transactions/sync endpoint, cursor behavior, transaction object fields
- [Plaid API - Link](https://plaid.com/docs/api/link/) - /link/token/create parameters, products, update mode
- [Plaid API - Items](https://plaid.com/docs/api/items/) - /item/get, /item/remove, ITEM_LOGIN_REQUIRED flow
- [Plaid API - Accounts](https://plaid.com/docs/api/accounts/) - Account object structure, types/subtypes, balances
- [Plaid Link - Web](https://plaid.com/docs/link/web/) - Link initialization, callbacks, React integration
- [Plaid Link - Update Mode](https://plaid.com/docs/link/update-mode/) - Re-authentication flow, when to use, webhook behavior
- [Plaid Webhooks](https://plaid.com/docs/api/webhooks/) - Webhook types, verification, delivery IPs
- [Plaid Transaction Webhooks](https://plaid.com/docs/transactions/webhooks/) - SYNC_UPDATES_AVAILABLE, legacy webhook types
- [Plaid Webhook Verification](https://plaid.com/docs/api/webhooks/webhook-verification/) - JWT/JWK verification flow, ES256, body hash
- [plaid-node GitHub](https://github.com/plaid/plaid-node) - SDK setup, Configuration object, PlaidEnvironments
- [react-plaid-link GitHub](https://github.com/plaid/react-plaid-link) - usePlaidLink hook, callbacks

### Secondary (MEDIUM confidence)
- [Plaid Sandbox docs](https://plaid.com/docs/sandbox/) - Development env decommissioned June 2024, Sandbox capabilities
- [npm: plaid v41.4.0](https://www.npmjs.com/package/plaid) - Current version confirmation

### Tertiary (LOW confidence)
- None -- all findings verified against official Plaid documentation

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official Plaid SDKs, well-documented API, verified against current docs
- Architecture: HIGH - Follows existing project modular pattern, standard Plaid integration patterns
- Pitfalls: HIGH - Common issues documented in Plaid's own troubleshooting guides and community reports
- Schema design: MEDIUM - Based on Plaid API response shapes; may need tuning for query patterns

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (Plaid API is stable; monthly SDK updates are additive)
