# Roadmap: FinAlly

## Overview

FinAlly delivers a consumer finance advocacy agent in six phases. We start with the secure foundation and CFPB data pipeline, then build the trust-first financial checkup that delivers value without requiring bank connection. Next we add Plaid-powered account connectivity, followed by the core differentiator: misbehavior detection and company intelligence. The final phases deliver complaint advocacy and guided financial decision workflows -- the features that turn passive data into active consumer defense.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - Auth, encryption, CFPB data pipeline, design system
- [x] **Phase 2: Financial Checkup** - Well-being assessment, scoring, AI agent with CFPB knowledge (completed 2026-03-15)
- [x] **Phase 3: Connected Accounts** - Plaid integration, account dashboard, transaction history (completed 2026-03-16)
- [x] **Phase 4: Intelligence** - Misbehavior detection engine, company report cards (completed 2026-03-16)
- [x] **Phase 5: Advocacy** - Complaint drafting and filing guidance, advocacy-first recommendations (completed 2026-03-17)
- [ ] **Phase 6: Guided Workflows** - Structured financial decision workflows

## Phase Details

### Phase 1: Foundation
**Goal**: Users can securely create accounts and the system has a complete CFPB knowledge base powering all downstream features
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, DATA-01, DATA-02, DATA-03, DATA-04, DATA-05, DATA-06, DESIGN-01, DESIGN-02, DESIGN-03, DESIGN-04
**Success Criteria** (what must be TRUE):
  1. User can sign up with Google or Apple OAuth, enable MFA, and log in across sessions
  2. All stored financial data is encrypted at rest (AES-256-GCM) and all connections use TLS 1.3
  3. CFPB data sources (Ask CFPB, complaint database, HMDA, credit card agreements, well-being survey, nonbank registry) are queryable by downstream features
  4. All pages render with a clean, professional, mobile-responsive design with clear visual hierarchy and proper financial data formatting
**Plans**: 4 plans

Plans:
- [x] 01-01-PLAN.md -- Auth, DB, encryption, MFA, security headers scaffold
- [x] 01-02-PLAN.md -- CFPB data pipeline (6 sources, pgvector RAG, cron refresh)
- [x] 01-03-PLAN.md -- Design system, landing page, login page, dashboard shell
- [x] 01-04-PLAN.md -- Gap closure: wire encrypt/decrypt into MFA TOTP secret handling

### Phase 2: Financial Checkup
**Goal**: Users receive immediate value through a personalized financial well-being assessment and AI-powered financial Q&A -- all before connecting a bank account
**Depends on**: Phase 1
**Requirements**: SCORE-01, SCORE-02, SCORE-03, SCORE-04, SCORE-05, AGENT-01, AGENT-02, AGENT-03, AGENT-04, AGENT-05
**Success Criteria** (what must be TRUE):
  1. User can complete the CFPB 10-question well-being assessment and receive an IRT-scored 0-100 result with national benchmarks by age, income, and education
  2. User sees personalized issue surfacing based on checkup results before being asked to connect a bank account
  3. User can ask financial questions in natural language and receive CFPB-grounded, cited answers that never cross the advocacy-to-advice line
  4. AI agent uses tool calling to access CFPB knowledge base and personalizes responses when financial data is available
**Plans**: 3 plans

Plans:
- [ ] 02-01-PLAN.md -- DB schema, CFPB well-being questions, IRT scoring library, benchmark retrieval
- [ ] 02-02-PLAN.md -- Typeform-style assessment UI, results page with score gauge, insights, and chat prompt
- [ ] 02-03-PLAN.md -- AI chat agent with CFPB tool calling, advocacy guardrails, source cards, message gating

### Phase 3: Connected Accounts
**Goal**: Users can securely connect bank accounts via Plaid and see a unified view of their financial accounts and transactions
**Depends on**: Phase 1, Phase 2
**Requirements**: PLAID-01, PLAID-02, PLAID-03, PLAID-04, PLAID-05, PLAID-06
**Success Criteria** (what must be TRUE):
  1. User can connect bank accounts via Plaid Link with clear data access explanation, and disconnect/delete data at any time
  2. User can see all connected account balances grouped by institution and type, and search/browse categorized transaction history
  3. System handles Plaid webhook events for transaction updates and gracefully manages re-authentication when banks force token refresh
  4. Well-being score updates continuously based on connected Plaid financial data (SCORE-04 dependency satisfied)
**Plans**: 3 plans

Plans:
- [ ] 03-01-PLAN.md -- Plaid DB schema, SDK client, link/exchange flow, account storage
- [ ] 03-02-PLAN.md -- Transaction sync engine, webhook verification/dispatch, transaction query
- [ ] 03-03-PLAN.md -- Accounts UI, disconnect/re-auth flows, transaction browsing, visual checkpoint

### Phase 4: Intelligence
**Goal**: Users see their financial institutions held accountable -- misbehavior in their accounts is detected and every company gets a public complaint report card
**Depends on**: Phase 3
**Requirements**: DETECT-01, DETECT-02, DETECT-03, DETECT-04, DETECT-05, DETECT-06, COMPANY-01, COMPANY-02, COMPANY-03, COMPANY-04
**Success Criteria** (what must be TRUE):
  1. System scans connected account transactions and flags excessive fees, unfavorable rates, suspicious patterns, and potential compliance violations
  2. User receives in-app alerts when misbehavior is detected and can view all issues in a prioritized dashboard
  3. User can look up any financial company's CFPB complaint report card showing complaint volume, resolution rates, response rates, and comparison to industry averages
  4. User's connected institutions are automatically scored with their report card data
**Plans**: 3 plans

Plans:
- [ ] 04-01-PLAN.md -- Detection engine: DB schema, four rule detectors (fees, rates, suspicious, compliance), engine orchestrator, API
- [ ] 04-02-PLAN.md -- Company intelligence: report card with cache-through, industry averages, institution name mapping, auto-scorer, API
- [ ] 04-03-PLAN.md -- Intelligence UI: issues dashboard, company search + report card, institution scores, webhook wiring, visual checkpoint

### Phase 5: Advocacy
**Goal**: Users can fight back against financial misbehavior through AI-drafted complaints and find better products ranked by consumer outcomes
**Depends on**: Phase 4
**Requirements**: COMPLAINT-01, COMPLAINT-02, COMPLAINT-03, COMPLAINT-04, COMPLAINT-05, COMPLAINT-06, RECS-01, RECS-02, RECS-03, RECS-04
**Success Criteria** (what must be TRUE):
  1. User can initiate a complaint from any detected issue with one click and receive an AI-drafted narrative using transaction evidence and relevant regulations
  2. User can review, edit, and then follow step-by-step guidance to submit through CFPB's complaint portal
  3. User can track complaint status and receive escalation suggestions when companies fail to respond satisfactorily
  4. User can see advocacy-ranked product recommendations personalized to their financial profile, with company complaint report cards alongside product features
  5. Recommendations explicitly disclose they are advocacy-based, not commission-based
**Plans**: TBD

Plans:
- [ ] 05-01: TBD
- [ ] 05-02: TBD
- [ ] 05-03: TBD

### Phase 6: Guided Workflows
**Goal**: Users can navigate major financial decisions through structured, data-driven workflows personalized to their situation
**Depends on**: Phase 3, Phase 4
**Requirements**: WORKFLOW-01, WORKFLOW-02, WORKFLOW-03, WORKFLOW-04, WORKFLOW-05
**Success Criteria** (what must be TRUE):
  1. User can access "Disputing Charges," "Choosing a Credit Card," and "Buying a House" workflows that pull data from their Plaid accounts and CFPB datasets
  2. Each workflow provides personalized, step-by-step guidance using the user's actual financial data
  3. Each workflow shows progress and allows saving and resuming later
**Plans**: 3 plans

Plans:
- [ ] 06-01-PLAN.md -- Workflow infrastructure: DB schema, types, wizard framework, definitions, API routes, shared component relocation
- [ ] 06-02-PLAN.md -- Workflow content: 12 step components (dispute, credit card, mortgage), pages, navigation
- [ ] 06-03-PLAN.md -- Integration: contextual help panel, deep links, AI suggest-workflow tool, visual checkpoint

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 4/4 | Complete | 2026-03-15 |
| 2. Financial Checkup | 3/3 | Complete   | 2026-03-15 |
| 3. Connected Accounts | 3/3 | Complete   | 2026-03-16 |
| 4. Intelligence | 3/3 | Complete   | 2026-03-16 |
| 5. Advocacy | 3/3 | Complete   | 2026-03-17 |
| 6. Guided Workflows | 0/3 | Not started | - |
