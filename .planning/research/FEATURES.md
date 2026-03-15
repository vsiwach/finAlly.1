# Feature Landscape

**Domain:** Consumer Finance AI Advocacy Agent
**Researched:** 2026-03-15
**Confidence:** MEDIUM (training data only -- web search unavailable; based on established knowledge of Credit Karma, Mint, NerdWallet, CFPB tools, Plaid ecosystem, and AI financial assistants)

## Table Stakes

Features users expect from a personal finance tool. Missing any of these and the product feels incomplete or untrustworthy.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Secure authentication** | Users will not connect bank accounts without trust signals. Every fintech has this. | Medium | Use OAuth/social login + MFA. Passkeys for forward-looking UX. Do NOT roll custom password hashing. |
| **Plaid account linking** | Mint, Credit Karma, Copilot, Monarch all connect accounts. Manual entry is dead for this category. | Medium | Plaid Link handles UI. Need token exchange, webhook handling, error recovery. Sandbox for dev. |
| **Account balance dashboard** | Users expect to see their money at a glance. Every connected finance app shows this. | Low | Pull from Plaid Balance product. Group by institution, account type. |
| **Transaction history with search** | Mint set this expectation 15 years ago. Users want to see and search their transactions. | Low-Medium | Plaid Transactions product. Need categorization, date filtering, merchant search. |
| **Spending categorization** | Auto-categorized transactions are baseline. Mint, YNAB, Copilot, Monarch all do this. | Low | Plaid provides categories. Enhance with AI re-categorization for accuracy. |
| **Financial well-being score** | The project's core differentiator starts here -- but a "score" itself is table stakes (Credit Karma has credit score, Mint had financial health). | Medium | CFPB's validated 10-question Financial Well-Being Scale. Score 0-100, maps to national percentiles. |
| **AI chat for financial questions** | ChatGPT and Copilot have normalized AI Q&A. Users expect conversational answers. | Medium | Grounded in CFPB Ask CFPB knowledge base + user's Plaid data for personalization. |
| **Data encryption and privacy controls** | Fintech table stakes post-2020. Users demand visibility into how data is stored/used. | Medium | Encryption at rest (AES-256) and in transit (TLS 1.3). Clear privacy policy. Data deletion capability. |
| **Mobile-responsive web** | Not a native app (out of scope), but the web app must work perfectly on phones. | Low | Tailwind responsive utilities handle this. Test on iOS Safari and Android Chrome. |
| **Notification of issues** | If the app detects a problem (fee, suspicious charge), users expect to be told proactively. | Medium | In-app alerts at minimum. Email notifications as fast follow. |

## Differentiators

Features that set FinAlly apart from Credit Karma, Mint (RIP), NerdWallet, and generic AI chatbots. These create the moat.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Financial checkup onboarding flow** | No competitor starts with a structured well-being assessment BEFORE asking for bank access. This builds trust and provides value before the "connect your bank" ask. Credit Karma jumps straight to credit score; NerdWallet jumps to product recs. | Medium | 10-question CFPB well-being assessment -> score -> personalized issue surfacing -> THEN invite Plaid connection. Reduces drop-off on Plaid Link. |
| **CFPB well-being score with national benchmarks** | Credit Karma shows credit score but no holistic well-being measure. CFPB's methodology is validated research, not a marketing metric. Benchmarking against national data (by age, income, education) gives meaningful context. | Medium-High | Need to ingest CFPB Financial Well-Being Survey data for percentile calculations. Score combines self-assessment (10 questions) with Plaid-derived financial indicators. |
| **Misbehavior detection engine** | NO consumer app actively scans for bank/lender misbehavior. Credit Karma tells you your score; FinAlly tells you your bank is ripping you off. This is the core advocacy differentiator. | High | Pattern detection across: (1) excessive fees vs. industry norms, (2) APR vs. market rates, (3) suspicious/unauthorized charges, (4) compliance red flags (TILA, FCRA, FDCPA violations). Requires rule engine + AI analysis. |
| **Complaint advocacy flow (draft -> submit -> track -> escalate)** | CFPB's complaint portal is bureaucratic and intimidating. Nobody guides you through it. FinAlly drafts the complaint using AI, auto-populates from Plaid data, submits to CFPB, tracks response, and suggests escalation. | High | Need to understand CFPB complaint submission requirements. AI drafts complaint narrative from detected issues. Status tracking via CFPB API polling or manual update flow. |
| **Guided decision workflows** | NerdWallet has static articles. CFPB has static tool pages. Nobody provides personalized, step-by-step decision flows that incorporate YOUR financial data. "Should I refinance?" answered with YOUR numbers, not generic advice. | Medium-High | Workflow engine for: buying a house (with HMDA data), fixing credit, disputing charges, choosing credit cards (with agreement data), auto loans, student loans. Each workflow pulls from relevant CFPB datasets + user's Plaid data. |
| **Advocacy-first product recommendations** | Credit Karma and NerdWallet make money recommending products by commission. FinAlly recommends by factoring in CFPB complaint rates against the company. "Chase offers 2% cash back, but has 3x the complaint rate of Discover." | Medium | Cross-reference CFPB complaint database with product features. Rank by consumer outcomes, not affiliate revenue. This is the anti-NerdWallet positioning. |
| **Company report cards** | No consumer app rates financial companies by their complaint track record. CFPB data is public but hard to interpret. FinAlly makes it digestible. | Medium | Aggregate CFPB complaint data by company: complaint volume, resolution rates, timely response rates, common complaint categories. Compare against industry averages. |
| **Full CFPB knowledge base integration** | Ask CFPB has hundreds of Q&A articles. Credit card agreement database has terms for thousands of cards. HMDA has mortgage data. Nobody surfaces all of this through a personalized AI layer. | Medium-High | Data pipeline ingesting: Ask CFPB (Q&A), complaint database (14M+ records), HMDA (mortgage data), credit card agreements, prepaid agreements, nonbank registry. AI uses these as context for personalized answers. |
| **Proactive financial health monitoring** | Copilot and Monarch show you what happened. FinAlly tells you what is ABOUT to go wrong and what to do about it. Recurring fee increases, subscription creep, cash flow projections. | High | Requires time-series analysis on transaction data. Trend detection, anomaly flagging, predictive cash flow. Goes beyond reporting into forecasting. |
| **Dispute assistance with evidence gathering** | If misbehavior is detected, FinAlly assembles the evidence package: transaction records, fee history, rate comparisons, relevant regulations. Nobody automates this. | High | Pulls transaction evidence from Plaid, relevant CFPB regulations, complaint precedents from database. Generates PDF evidence package for complaints or disputes. |

## Anti-Features

Features to explicitly NOT build. These are tempting but misaligned with the advocacy mission or technically dangerous.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Financial advice / "you should invest in X"** | Regulatory minefield. Fiduciary liability. FinAlly is advocacy (defending consumer rights) not advisory (recommending investments). Crossing this line invites SEC/FINRA scrutiny. | Frame everything as information and advocacy. "Based on CFPB data, this company has high complaint rates" not "You should switch banks." Provide data, let users decide. |
| **Affiliate-driven product recommendations** | Destroys trust and conflicts with advocacy mission. The moment you take commission from Chase, you cannot credibly flag Chase's complaint rate. This is exactly what NerdWallet does. | Revenue model must NOT depend on product referrals. Recommendations ranked purely by consumer outcome metrics (complaint rates, fee structures, consumer satisfaction). |
| **Money movement / payment initiation** | Plaid Transfer exists but introduces massive liability. Moving money on behalf of users requires money transmitter licenses in most states. Way out of scope for v1. | Read-only Plaid access only. Show users their data, detect issues, file complaints. Never touch their money. |
| **Credit score monitoring** | Credit Karma owns this space completely. Building a credit score feature makes FinAlly "another Credit Karma" instead of "the anti-Credit Karma." Also requires Equifax/Experian/TransUnion partnerships. | Focus on financial WELL-BEING score (CFPB methodology), which is a broader, more meaningful measure. Acknowledge credit score exists but do not replicate it. |
| **Budgeting tools / envelope system** | YNAB, Monarch, Copilot own budgeting. Building yet another budgeting tool dilutes the advocacy focus and competes in a crowded space. | Surface spending patterns as context for advocacy (e.g., "You spent $400 on bank fees this year -- here is how to fight back") but do not build budget creation/tracking. |
| **Social features / sharing** | Financial data is deeply private. Social features (compare with friends, share scores) create privacy risks and are antithetical to the trust-first positioning. | Keep the experience private and personal. The only "sharing" is filing complaints with CFPB on behalf of the user. |
| **Gamification (badges, streaks, points)** | Trivializes serious financial advocacy. This is not Duolingo for money. Users dealing with predatory fees do not want confetti animations. | Use clear, professional progress indicators. "3 of 5 steps completed in your complaint" not "You earned the Complaint Champion badge!" |
| **Real-time stock/crypto tracking** | Out of domain. Consumer finance advocacy is about protecting people from bad actors, not helping them trade. Also a regulatory nightmare. | If users ask about investments, point them to relevant CFPB/SEC resources. Do not build any trading or portfolio features. |
| **White-label / B2B platform** | Splits focus. B2B means serving companies, which conflicts with advocating against companies. | Individual consumers only for v1 and likely v2. The user IS the customer, not a business. |

## Feature Dependencies

```
Secure Auth ─────────────────────────────────────────────────────────┐
                                                                     │
Financial Checkup (10 questions) ──── No dependencies, standalone    │
    │                                                                │
    ├──> Well-Being Score (requires checkup answers)                 │
    │        │                                                       │
    │        └──> Benchmarked Score (requires national survey data)  │
    │                                                                │
    └──> Personalized Recommendations (requires checkup + score)     │
                                                                     │
Plaid Account Linking (requires Auth) ──────────────────────────────┘
    │
    ├──> Account Dashboard (requires Plaid balances)
    │
    ├──> Transaction History (requires Plaid transactions)
    │        │
    │        ├──> Spending Categorization (requires transactions)
    │        │
    │        └──> Misbehavior Detection (requires transactions + fee rules)
    │                 │
    │                 ├──> Issue Alerts (requires detection results)
    │                 │
    │                 └──> Evidence Gathering (requires detection + transactions)
    │                          │
    │                          └──> Complaint Draft (requires evidence)
    │                                   │
    │                                   └──> Complaint Submit + Track
    │
    ├──> Guided Workflows (requires Plaid data + CFPB knowledge base)
    │
    └──> Proactive Monitoring (requires transaction time-series)

CFPB Data Pipeline (independent, no user auth needed)
    │
    ├──> Ask CFPB Knowledge Base ──> AI Chat grounding
    │
    ├──> Complaint Database ──> Company Report Cards
    │                       ──> Advocacy Product Recommendations
    │
    ├──> HMDA Data ──> Mortgage Decision Workflows
    │
    ├──> Credit Card Agreements ──> Product Comparison Workflows
    │
    └──> Nonbank Registry ──> Misbehavior Context
```

## MVP Recommendation

### Phase 1: Trust and Value Before Bank Connection

Prioritize features that deliver value WITHOUT requiring Plaid connection, to earn trust:

1. **Financial checkup flow** (10-question CFPB well-being assessment) -- no bank connection needed, immediate value
2. **Well-being score with national benchmarks** -- gives users a meaningful result from the checkup
3. **AI chat grounded in Ask CFPB** -- answer financial questions using CFPB knowledge base, no personal data needed
4. **CFPB data pipeline** (Ask CFPB, complaint database) -- powers chat and report cards
5. **Company report cards** -- "Look up your bank's complaint record" works without Plaid

### Phase 2: Connected Financial Advocacy

After trust is established, introduce bank connection:

6. **Plaid account linking** -- now users trust you enough to connect
7. **Account dashboard + transaction history** -- table stakes once connected
8. **Misbehavior detection** -- the core differentiator, scan for fees/issues
9. **Issue alerts** -- tell users what was found

### Phase 3: Action and Advocacy

Turn detection into action:

10. **Complaint advocacy flow** (draft, submit, track) -- the payoff of detection
11. **Guided decision workflows** (start with 2-3: disputing charges, choosing a credit card, buying a house)
12. **Advocacy-first product recommendations** -- cross-referencing complaint data with product features

### Defer to Later

- **Proactive monitoring** -- requires substantial transaction history and time-series analysis. Phase 4.
- **Evidence gathering with PDF export** -- valuable but complex. Phase 4.
- **Full HMDA/mortgage workflow integration** -- niche audience. Phase 4+.
- **Prepaid agreement analysis** -- low priority dataset. Phase 5+.

## Competitive Landscape Context

| Competitor | What They Do Well | What They Miss (FinAlly's Opportunity) |
|------------|-------------------|---------------------------------------|
| **Credit Karma** | Credit score monitoring, product marketplace, tax filing | Recommendations are affiliate-driven. No advocacy. No misbehavior detection. |
| **NerdWallet** | Content quality, product comparison, SEO dominance | Static content, not personalized. Commission-driven recs. No account connection. |
| **Mint** (defunct 2024) | Pioneered account aggregation, budgeting | Dead. Users scattered to Monarch, Copilot, Credit Karma. Left a gap in advocacy. |
| **Monarch Money** | Beautiful budgeting, account aggregation, net worth tracking | Pure budgeting/tracking. No advocacy, no complaint filing, no misbehavior detection. |
| **Copilot** | Slick mobile budgeting, transaction categorization | iOS only, budgeting focused. No consumer protection angle. |
| **CFPB Tools** | Authoritative data, validated methodologies, complaint system | Static web pages. No personalization. Bureaucratic complaint UX. No account connection. |
| **ChatGPT/Claude** | General financial Q&A, conversational | No account data. Generic answers. No CFPB integration. No complaint filing. Hallucination risk on financial facts. |
| **Cleo** | AI-powered chat, spending insights, "roast me" feature | Targets younger demographic. No advocacy mission. Limited to budgeting insights. |

## Sources

- CFPB Financial Well-Being Scale: published methodology with 10-question assessment producing 0-100 score, with national survey benchmarks by age/income/education (MEDIUM confidence -- well-established public methodology from training data)
- CFPB Consumer Complaint Database: 14M+ complaints, public API with search/filter/aggregations (HIGH confidence -- documented in PROJECT.md and well-known public API)
- Plaid product suite: Auth, Transactions, Balance, Identity, Investments, Liabilities products (MEDIUM confidence -- established products from training data, verify current API versions)
- Competitor feature sets: based on training data knowledge of Credit Karma, NerdWallet, Mint, Monarch, Copilot, Cleo as of early 2025 (MEDIUM confidence -- products may have evolved)
- CFPB Ask CFPB: JSON API for Q&A content across financial categories (MEDIUM confidence -- confirmed in PROJECT.md context)
- Regulatory constraints around financial advice vs. advocacy: well-established legal distinction (MEDIUM confidence -- consult legal counsel for production)
