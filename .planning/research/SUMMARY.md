# Research Summary: FinAlly

**Domain:** Consumer Finance AI Advocacy Agent
**Researched:** 2026-03-15
**Overall confidence:** MEDIUM (web verification tools unavailable; based on project memory, existing research files, and training data through May 2025)

## Executive Summary

FinAlly is a consumer finance advocacy agent that combines Plaid financial data, CFPB public datasets, and AI (Claude via Vercel AI SDK v6) to detect financial misbehavior, file complaints, and guide users through financial decisions. The stack is well-established: Next.js 15 (App Router), Drizzle ORM + Neon Postgres, Auth.js v5, Tailwind + shadcn/ui, deployed on Vercel. This is a validated modern fintech stack with no exotic dependencies.

The key technical risks are not in the stack itself but in three integration domains: (1) Plaid token lifecycle management and production data messiness, (2) CFPB complaint submission (no public write API exists -- this changes the complaint filing feature fundamentally), and (3) AI guardrails to prevent the agent from crossing the advocacy-to-advice regulatory line. All three require careful architectural decisions in the earliest phases.

The feature landscape has a clear hierarchy: financial well-being assessment and CFPB knowledge base search deliver value without requiring bank connection, building trust before the high-friction Plaid Link step. Misbehavior detection and complaint advocacy are the core differentiators no competitor offers. The anti-NerdWallet positioning (advocacy-first recommendations factoring complaint rates, not affiliate commissions) is the strategic moat.

The modular architecture (features never import from other features, shared services as the integration layer) is sound and should be enforced from day one. The AI agent acts as the integration hub, using tool calling to reach into Plaid data, CFPB knowledge, detection results, and workflow state without creating direct feature-to-feature coupling.

## Key Findings

**Stack:** Next.js 15 + Vercel AI SDK v6 + Drizzle/Neon Postgres + Auth.js v5 + Plaid SDK + Tailwind/shadcn. Validated, no exotic choices. AI SDK v6 has critical breaking changes from v4 that must be followed exactly.

**Architecture:** Server-centric modular monolith. Features isolated in `src/features/`, shared infrastructure in `src/shared/`. AI agent uses tool calling as the integration pattern. Tiered CFPB data strategy (live API for queries, batch ingestion for RAG/embeddings).

**Critical pitfall:** CFPB has no public complaint submission API. The complaint filing feature must be architected as guided document preparation (drafting + evidence gathering) with the user completing submission on CFPB's site, not as automated form submission. This should be validated in Phase 1 research before promising the feature.

## Implications for Roadmap

Based on research, suggested phase structure:

1. **Foundation + Trust** - Auth, DB schema, encryption, financial well-being assessment, CFPB data pipeline (Ask CFPB + complaint DB)
   - Addresses: Secure auth, well-being score, AI chat grounded in CFPB data
   - Avoids: Premature Plaid integration before trust is established
   - Rationale: Users get value (well-being score, AI financial Q&A, company report cards) before being asked to connect bank accounts

2. **Connected Financial Data** - Plaid Link integration, transaction sync, account dashboard, basic fee detection
   - Addresses: Plaid account linking, transaction history, first misbehavior detection
   - Avoids: Plaid permission scope creep (start with transactions only)
   - Rationale: Bank connection is the highest-friction step; must come after trust is built

3. **Intelligence + Detection** - Full misbehavior detection engine, company complaint intelligence, advocacy-first recommendations
   - Addresses: Rate analysis, suspicious patterns, compliance red flags, company comparison
   - Avoids: Over-promising detection accuracy (conservative thresholds, show evidence)
   - Rationale: Detection is the core differentiator but requires transaction data from Phase 2

4. **Advocacy + Workflows** - Complaint drafting/filing, guided financial decision workflows, escalation paths
   - Addresses: Complaint advocacy flow, guided workflows (start with 2-3)
   - Avoids: Assuming automated CFPB submission (build as document preparation)
   - Rationale: Most complex features, benefit from all prior infrastructure being stable

**Phase ordering rationale:**
- Auth and DB are prerequisites for everything -- must be Phase 1
- Well-being assessment requires no Plaid (just 10 questions + scoring) -- delivers immediate value
- CFPB data pipeline is independent of user auth and powers AI chat, company reports -- start early
- Plaid integration is high-friction and high-complexity -- defer until trust features exist
- Detection depends on Plaid transaction data -- must follow Plaid integration
- Complaint filing depends on detection results and CFPB knowledge -- comes last
- Guided workflows are the most complex UI and benefit from all services being available

**Research flags for phases:**
- Phase 1: Need to verify CFPB Financial Well-Being Scale scoring methodology (IRT-based, not simple sum). Need to verify Auth.js v5 stable API surface.
- Phase 2: Need to verify Plaid transactionsSync cursor behavior in Development environment. Test with real bank data early.
- Phase 3: Need compliance research on what constitutes "financial advice" vs "advocacy" for the detection output language.
- Phase 4: CRITICAL -- must validate CFPB complaint submission mechanism. No public API exists. Research partner/programmatic channels or design as guided document preparation.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | Core stack validated by project memory. Specific version numbers need npm verification. AI SDK v6 API surface confirmed in memory. |
| Features | MEDIUM | Feature landscape well-mapped from competitor analysis and CFPB tools. Complaint submission mechanism unverified (critical gap). |
| Architecture | HIGH | Modular monolith pattern is well-established. Feature isolation rules from project memory. Data flows are standard for this stack. |
| Pitfalls | MEDIUM | Plaid and AI pitfalls well-documented in training data. CFPB-specific pitfalls (rate limits, submission) need live verification. Regulatory guidance on advice vs. advocacy should be reviewed by legal counsel. |

## Gaps to Address

- **CFPB complaint submission process:** Must be researched thoroughly before Phase 4. No public write API confirmed. This could change the complaint filing feature from "automated submission" to "guided document preparation."
- **CFPB Financial Well-Being Scale scoring tables:** Need to download and verify the exact IRT scoring methodology. Simple sum != validated score.
- **Plaid Development environment access:** Need Plaid API keys and Development environment access early to test with real bank data. Sandbox testing alone is insufficient.
- **Regulatory review:** The advocacy-vs-advice line needs legal counsel review before production deployment of AI features.
- **HMDA API current status:** The HMDA data portal (ffiec.cfpb.gov) API should be verified for current availability and rate limits before building mortgage-related workflows.
- **Version pinning:** All npm package versions should be verified against npm registry before first install. Training data versions may be behind.
