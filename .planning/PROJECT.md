# FinAlly

## What This Is

FinAlly is an AI-powered consumer finance advocacy agent that replaces the static CFPB consumer tools with a personalized, action-capable experience. It connects to users' real financial accounts via Plaid, analyzes their financial health using CFPB's validated methodologies and public datasets, guides them through financial decisions with step-by-step workflows, and takes action on their behalf — including filing complaints against financial companies exhibiting misbehavior.

## Core Value

Every American consumer gets a 24/7 financial advocate that knows their actual financial situation and fights for them — turning CFPB's public data and consumer protections from passive resources into active, personalized defense.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Financial checkup onboarding flow (well-being assessment → surfaces issues → recommends next steps)
- [ ] Plaid integration for read-only account/transaction access
- [ ] Financial well-being score using CFPB's 10-question methodology + Plaid data, benchmarked against national survey data
- [ ] Guided workflows for major financial decisions (buying a house, fixing credit, disputing charges, choosing products)
- [ ] AI agent that answers financial questions with personalized context from Plaid + CFPB knowledge base
- [ ] Full CFPB data pipeline: Ask CFPB answers, complaint database, HMDA data, credit card agreements, surveys, prepaid agreements
- [ ] Misbehavior detection from Plaid data: excessive fees, rate problems, suspicious patterns, compliance violations
- [ ] Advocacy-first product recommendations: personalized to user's profile, factoring in company complaint rates
- [ ] Full complaint advocacy flow: draft complaint → submit to CFPB → track status → escalate if unresolved
- [ ] Secure authentication (approach to be determined by research — fintech best practices)
- [ ] Persistent user accounts with encrypted financial data storage

### Out of Scope

- Mobile native apps — web-first for v1
- Real-time payment initiation or money movement via Plaid
- Financial advisor or fiduciary services (this is advocacy, not advice)
- White-label or B2B deployment — individual consumers only for v1

## Context

**CFPB Public Databases Available:**
- Consumer Complaint Database (14M+ complaints, full API with search/filter/aggregations)
- Ask CFPB (hundreds of Q&A across 12+ financial categories)
- HMDA Data Portal (home mortgage disclosure data, public API)
- Credit Card Agreements Database (searchable terms/conditions)
- Prepaid Account Agreements Database
- Nonbank Registry (corporate offender data)
- Consumer Credit Trends (monthly dashboards)
- Mortgage Performance Trends
- Financial Well-Being Survey data (national benchmarks)
- Making Ends Meet Survey
- National Survey of Mortgage Borrowers

**CFPB Consumer Tool Categories Being Replaced:**
- Buying a house, auto loans, paying for college, retirement planning, tax filing
- Disaster/emergency financial guidance, job loss resources
- Military financial lifecycle, money management for loved ones
- Financial well-being score assessment
- Complaint submission and tracking

**Plaid Integration Scope:**
- Account balances and details (checking, savings, credit, loans)
- Transaction history with categorization
- Fee detection and pattern analysis
- Rate/APR comparison against market data
- Recurring charge identification

**Detection Categories:**
1. Excessive fees — overdraft fees, hidden charges, unusual fee patterns
2. Rate problems — APR higher than market, undisclosed rate changes, unfavorable terms
3. Suspicious patterns — unauthorized charges, duplicate billing, unexplained debits
4. Compliance issues — violations of TILA, FCRA, FDCPA and other consumer protection laws

## Constraints

- **Plaid**: Requires Plaid API keys and sandbox/development environment for testing
- **CFPB APIs**: Public, no authentication needed — but rate limits apply
- **Data sensitivity**: Financial data requires encryption at rest and in transit, secure token storage
- **Regulatory**: Cannot provide financial advice — must frame as advocacy and information
- **CFPB Complaints**: Submission integration requires understanding CFPB's submission process and requirements

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Guided workflows over chat-first | Users making financial decisions benefit from structured step-by-step flows over freeform chat | — Pending |
| Financial checkup as onboarding | Assessment-first approach surfaces issues before asking for bank connection, building trust | — Pending |
| Full data pipeline over RAG-only | Comprehensive knowledge base from all CFPB datasets enables deeper analysis and better recommendations | — Pending |
| Advocacy-first product recs | Factoring complaint data into recommendations aligns with consumer advocacy mission | — Pending |
| Benchmarked well-being score | Comparing against national survey data gives users meaningful context for their score | — Pending |
| Tech stack | Let research determine best stack for fintech AI agent | — Pending |
| Auth approach | Let research determine best auth for fintech (email/password, OAuth, passkeys, etc.) | — Pending |

---
*Last updated: 2026-03-15 after initialization*
