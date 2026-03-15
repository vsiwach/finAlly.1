# Domain Pitfalls

**Domain:** Consumer finance AI advocacy agent (Plaid + CFPB data + LLM)
**Researched:** 2026-03-15
**Overall confidence:** MEDIUM (based on training knowledge; web verification tools were unavailable)

---

## Critical Pitfalls

Mistakes that cause rewrites, legal exposure, or fundamental trust destruction.

### Pitfall 1: LLM Hallucinating Financial Facts

**What goes wrong:** The AI agent fabricates specific numbers -- interest rates, fee amounts, regulatory citations, complaint statistics, or legal rights -- that sound authoritative but are wrong. A user acts on hallucinated information (e.g., "you're entitled to a refund under Regulation E" when the situation doesn't qualify) and suffers financial harm.

**Why it happens:** LLMs are trained to produce fluent, confident text. Financial questions often have precise numerical answers. The model will generate plausible-sounding numbers rather than admitting uncertainty. Retrieval-augmented generation (RAG) reduces but does not eliminate this -- the model can still hallucinate details not present in retrieved context.

**Consequences:** User takes harmful financial action. Legal liability for the platform. Destruction of trust that is nearly impossible to rebuild in finance. Potential regulatory scrutiny if CFPB or FTC views this as deceptive practices.

**Prevention:**
- Every factual claim the AI makes about a user's finances MUST be grounded in actual Plaid data or CFPB database results, with citations visible to the user.
- Use structured tool calls for all numerical/factual queries -- never let the LLM "remember" or "calculate" financial data from context alone.
- Implement a citation requirement: if the AI cannot point to a specific data source for a claim, it must say "I don't have that information" rather than guess.
- For regulatory citations (TILA, FCRA, FDCPA, Reg E, etc.), maintain a curated knowledge base of actual regulatory text. Never rely on the LLM's parametric knowledge for legal citations.
- Add a disclaimer layer: "This is informational advocacy, not legal or financial advice."

**Detection:** Spot-check AI responses against ground truth data. Monitor for responses that contain specific numbers without corresponding tool call results. User reports of incorrect information.

**Phase:** Must be addressed in Phase 1 (core AI agent). This is architectural -- retrofitting citation grounding is extremely painful.

---

### Pitfall 2: Plaid Access Token Lifecycle Mismanagement

**What goes wrong:** Plaid access tokens expire, get revoked by banks, or become stale due to MFA challenges -- and the app either crashes, shows stale data without warning, or silently fails to detect account changes.

**Why it happens:** Plaid's `access_token` is not permanent. Banks can force re-authentication at any time (the `ITEM_LOGIN_REQUIRED` error). OAuth-based connections have their own renewal flows. Developers often build the happy path (token works, data flows) and ignore the degraded states.

**Consequences:** Users see stale financial data and make decisions based on it. Misbehavior detection misses new fees because transaction sync stopped days ago. Users lose trust when they see their app showing last week's balance. In the worst case, the app stores tokens that are no longer valid and never notifies the user.

**Prevention:**
- Build a `PlaidItemStatus` model from day one that tracks: last successful sync, current error state, whether re-link is needed.
- Implement Plaid webhooks (`ITEM_ERROR`, `TRANSACTIONS_SYNC`, `HOLDINGS_UPDATE`) rather than polling. Webhooks are the intended consumption pattern.
- When an item enters error state, immediately surface a re-link flow to the user via Plaid Link's update mode.
- Show "last updated" timestamps on all financial data. Never display data without indicating its freshness.
- Use Plaid's `/transactions/sync` (cursor-based) rather than `/transactions/get` (date-based). The sync endpoint handles additions, modifications, and removals properly.

**Detection:** Monitor webhook delivery. Track time since last successful sync per item. Alert on items in error state for more than 24 hours.

**Phase:** Must be designed in Phase 1 (Plaid integration), fully implemented by Phase 2. The data model for item health tracking must exist from the start.

---

### Pitfall 3: Treating CFPB Complaint Submission as a Simple API Call

**What goes wrong:** The team assumes filing a CFPB complaint is a straightforward POST to an API, builds it as such, and discovers that CFPB complaint submission is actually a multi-step, browser-based process with no public submission API.

**Why it happens:** The CFPB has a robust public READ API for the complaint database (search, filter, aggregate existing complaints). Developers assume a corresponding WRITE API exists. It does not. Complaint submission goes through consumerfinance.gov's web forms, which involve multiple steps, specific field validations, category selections, and narrative requirements.

**Consequences:** Major feature (complaint advocacy flow) requires complete rearchitecting. Timeline blown. Either need to build a guided form that mirrors CFPB's process, or explore browser automation (which is fragile and possibly against ToS).

**Prevention:**
- Research the actual CFPB complaint submission process thoroughly before committing to a timeline. The submission flow is at consumerfinance.gov/complaint/.
- Build the complaint advocacy flow as a guided document preparation tool first: help users draft their complaint narrative, gather supporting evidence, organize the facts -- then direct them to CFPB's official submission form with pre-prepared content they can paste.
- If automated submission is a goal, investigate whether CFPB offers any partner/programmatic submission channels (some government agencies do for verified intermediaries).
- Consider the complaint TRACKING as a separate, more achievable feature -- users can input their complaint ID and the app monitors status via the public database.

**Detection:** Try to find the submission API endpoint early. If you cannot find it in CFPB API docs, it does not exist.

**Phase:** Phase 1 research must validate the submission approach. Do NOT promise automated submission until the mechanism is confirmed.

---

### Pitfall 4: Storing Financial Data Without Adequate Encryption and Access Controls

**What goes wrong:** Plaid tokens, account numbers, transaction data, or user financial profiles are stored in plaintext or with inadequate encryption. A database breach exposes sensitive financial information for potentially thousands of users.

**Why it happens:** Developers focus on features first, security later. Neon Postgres (the planned DB) provides encryption at rest by default, but that only protects against disk theft -- it does not protect against SQL injection, admin access, or application-level breaches. Plaid access tokens are especially sensitive because they grant ongoing access to a user's bank accounts.

**Consequences:** Regulatory violation (state financial data protection laws, potentially GLBA if classified as a financial institution). User harm from identity theft. Platform shutdown. Reputational destruction.

**Prevention:**
- Plaid access tokens: encrypt at the application level before storing in the database. Use a dedicated secrets manager or at minimum AES-256 encryption with keys stored separately from the database (environment variables at minimum, KMS preferred).
- Never store raw account numbers. Plaid provides masked account numbers -- use those for display. If full numbers are needed for any workflow, fetch them on-demand and never persist.
- Transaction data: encrypt sensitive fields (amounts, descriptions, merchant names) at rest at the application level. Consider column-level encryption in Drizzle ORM.
- Implement row-level access controls: a user's query should NEVER be able to return another user's financial data. Test this explicitly.
- Audit logging: log every access to financial data (who, when, what).

**Detection:** Security audit before any Plaid integration goes to production. Penetration testing. Review database queries for missing WHERE clauses on user_id.

**Phase:** Security architecture must be defined in Phase 1. Encryption utilities and access control patterns must exist before any financial data is stored.

---

### Pitfall 5: Financial Advice vs. Financial Advocacy -- Regulatory Line Crossing

**What goes wrong:** The AI agent says "you should move your money to X bank" or "refinance your mortgage now" or "this investment is better." These statements cross from advocacy/information into financial advice, which is regulated by the SEC, FINRA, and state regulators. The platform is operating as an unregistered investment adviser or financial planner.

**Why it happens:** The line between "here's information to help you decide" and "here's what you should do" is blurry. LLMs naturally produce directive language ("You should...", "I recommend..."). Product pressure pushes toward more actionable, prescriptive outputs because that feels more valuable.

**Consequences:** Regulatory enforcement action. Cease and desist. Fines. Forced shutdown. Personal liability for founders.

**Prevention:**
- System prompt must explicitly instruct the AI to never give directive financial advice. Use language patterns like "Based on CFPB data, consumers in similar situations have..." rather than "You should..."
- Build a content filter that flags directive language patterns: "you should", "I recommend", "the best option is", "you need to", etc.
- Frame all outputs as information and advocacy: "Here are your options", "Here's what the data shows", "Here's how to file a complaint about this."
- Product recommendations must be framed as comparisons with data, not recommendations. Show complaint rates, fee structures, terms -- let the user decide.
- Include persistent disclaimers. Not just footer text, but contextual disclaimers near any output that could be construed as advice.
- Have a compliance-aware person review AI outputs periodically.

**Detection:** Regular audit of AI conversation logs for directive financial language. User feedback that indicates they're treating the app as a financial advisor.

**Phase:** System prompt design and content filtering in Phase 1 (core AI). Ongoing monitoring from Phase 2 onward.

---

## Moderate Pitfalls

### Pitfall 6: CFPB API Pagination and Rate Limit Blindness

**What goes wrong:** The CFPB complaint database has 14M+ complaints. Developers write queries that try to fetch too much data at once, hit undocumented rate limits, or fail to handle pagination correctly -- resulting in incomplete data that skews analysis.

**Why it happens:** The CFPB API returns paginated results (typically max 100 per page). Building a company complaint profile requires fetching potentially thousands of complaints across many pages. Rate limits are not well-documented and vary. The API can also be slow for large aggregation queries.

**Prevention:**
- Build a caching layer from day one. Company complaint profiles should be computed and cached, not fetched on every user request.
- Use the aggregation endpoints (e.g., `_suggest`, date histograms) instead of fetching individual complaints when possible.
- Implement exponential backoff with jitter for rate limit responses.
- Set reasonable pagination limits: fetch the most recent N complaints for display, use aggregations for statistics.
- Schedule background data pipeline jobs (daily/weekly) to pre-compute company risk scores rather than real-time querying.

**Detection:** Monitor API response times and error rates. Track cache hit rates. Alert on queries that take more than 5 seconds.

**Phase:** Data pipeline design in Phase 2 (CFPB integration). Cache architecture should be planned in Phase 1.

---

### Pitfall 7: Well-Being Score Methodology Misapplication

**What goes wrong:** The team implements the CFPB Financial Well-Being Scale (the 10-question survey) but misapplies the scoring methodology -- using raw sums instead of the validated IRT-based scoring, or benchmarking against incorrect demographic segments, or worse, inventing a "hybrid" score that mixes survey responses with Plaid data without statistical validation.

**Why it happens:** The CFPB Financial Well-Being Scale has a specific psychometric methodology (Item Response Theory scoring, not simple addition). The scoring tables are published but non-obvious. Developers see 10 questions with 1-5 scales and assume it's a simple sum. Additionally, the temptation to "enhance" the score with actual financial data (Plaid balances, spending patterns) sounds good but creates an unvalidated metric.

**Consequences:** Users receive inaccurate well-being scores. Benchmarking against national data becomes meaningless if the scoring method differs. The "enhanced" score has no statistical validity and could mislead users about their financial health.

**Prevention:**
- Use the exact CFPB scoring methodology. Download the scoring guide from CFPB and implement the published conversion tables (raw score to scaled score).
- Keep the validated 10-question score SEPARATE from any Plaid-derived insights. Present them side by side but do not combine them into one number.
- If building a "FinAlly Health Score" that incorporates Plaid data, be transparent that this is a proprietary metric, not the CFPB-validated score. Label it differently.
- Benchmark only the CFPB score against national data. The Plaid-derived metrics should benchmark against relevant cohorts if possible, but do not claim CFPB validation for proprietary metrics.

**Detection:** Compare your scoring implementation against CFPB's published examples. Test with known inputs and verify outputs match the scoring tables.

**Phase:** Phase 2 (financial well-being feature). Get the methodology right before building UI around it.

---

### Pitfall 8: Plaid Sandbox vs. Production Data Shape Divergence

**What goes wrong:** Everything works perfectly in Plaid Sandbox, then breaks in production because real bank data is messier, inconsistent, and has edge cases the sandbox doesn't model.

**Why it happens:** Plaid Sandbox returns clean, predictable data. Real bank data includes: transactions with no merchant name, duplicate transactions from pending-to-posted transitions, categorization inconsistencies across banks, accounts that appear and disappear, balances that temporarily go negative in unexpected ways, and transaction descriptions that are cryptic codes rather than readable names.

**Consequences:** Fee detection algorithms produce false positives (flagging legitimate transactions as suspicious). Misbehavior detection makes incorrect accusations against banks. Users lose trust due to wrong categorization or missed transactions.

**Prevention:**
- Move to Plaid Development environment (real bank connections with test credentials) as early as possible.
- Build robust transaction normalization: handle missing fields, clean merchant names, deduplicate pending/posted transactions.
- Fee detection must use conservative thresholds with human-readable explanations. "We detected what may be an overdraft fee of $35 on 3/12" not "Your bank charged you an illegal fee."
- Build a feedback loop: users can mark detected "issues" as correct or incorrect, improving detection over time.
- Test with multiple bank connections -- each bank's data format has quirks.

**Detection:** Track false positive rates in misbehavior detection. Monitor user corrections/dismissals of detected issues.

**Phase:** Phase 2 (Plaid integration). Transition to Development environment before building detection algorithms.

---

### Pitfall 9: Plaid Product Permissions Scope Creep

**What goes wrong:** The app requests too many Plaid products upfront (transactions, identity, liabilities, investments, etc.), triggering user suspicion, increasing bank connection failures, and possibly violating Plaid's terms around minimum necessary data access.

**Why it happens:** Developers want to "future-proof" by requesting all possible data products during initial Link flow. More products = more bank authentication friction. Some products (identity, liabilities) trigger additional bank verification steps. Users see a long list of permissions and abandon the connection flow.

**Consequences:** Low Plaid Link conversion rate. Users distrust the app for requesting too much access. Some banks fail authentication for certain product combinations. Plaid charges per product per connected item.

**Prevention:**
- Start with ONLY `transactions` product (which includes balance data). This covers the core use case: account overview, spending analysis, fee detection.
- Add additional products (identity, liabilities, investments) only when the user explicitly accesses a feature requiring them, using Plaid's product addition flow.
- Clearly explain WHY bank access is needed before launching Plaid Link. The onboarding flow (financial well-being assessment first, then bank connection) is the right approach -- it builds trust before asking for access.
- Track Plaid Link conversion rate as a critical metric. If it drops below 60%, investigate permission scope.

**Detection:** Plaid Link conversion rate monitoring. Drop-off analysis at the permission screen. User feedback about "too much access."

**Phase:** Phase 1 (Plaid integration design). Get the permission scope right from the start.

---

### Pitfall 10: AI Context Window Overflow with Financial History

**What goes wrong:** The AI agent tries to include too much financial data in the LLM context -- months of transactions, multiple account balances, complaint database results, CFPB articles -- and either hits token limits, degrades response quality due to "lost in the middle" effects, or incurs excessive API costs.

**Why it happens:** A user with 3 bank accounts might have 500+ transactions per month. Add complaint data, CFPB articles, and conversation history, and you quickly exceed useful context sizes. Developers stuff everything in, thinking more context = better responses.

**Consequences:** Degraded AI response quality (LLMs perform worse with very long contexts). High API costs from large prompts. Slow response times. The AI may ignore relevant data buried in the middle of a massive context.

**Prevention:**
- Pre-compute summaries: instead of passing raw transactions, pass computed summaries ("3 overdraft fees totaling $105 in March", "average monthly spending: $3,200 across 47 transactions").
- Use tool calls for on-demand data retrieval rather than pre-loading everything into context. The AI should call a `get_account_summary` tool, not receive a dump of all transactions.
- Implement a tiered context strategy: always include account summaries (small), include detailed transactions only for the specific topic being discussed, and fetch CFPB data on-demand via tools.
- Set a context budget: reserve ~30% for system prompt + conversation history, ~40% for tool results, ~30% for response generation.
- Use the Vercel AI SDK's multi-step tool calling (`stopWhen: stepCountIs(3)`) so the AI can iteratively request more specific data rather than getting everything upfront.

**Detection:** Monitor average prompt token counts. Track response quality degradation as conversations get longer. Alert on prompts exceeding 80% of context window.

**Phase:** Phase 1 (AI agent architecture). Context management strategy must be designed before building tool integrations.

---

## Minor Pitfalls

### Pitfall 11: CFPB Data Staleness and Agency Uncertainty

**What goes wrong:** The team builds deep dependency on CFPB APIs and data, then the CFPB undergoes political/structural changes (leadership changes, budget cuts, API deprecation) and data access becomes unreliable.

**Why it happens:** CFPB is a politically contested agency. Its data infrastructure has been stable historically, but API availability is not guaranteed. The agency's mandate and resources shift with administrations.

**Prevention:**
- Build a local mirror/cache of critical CFPB data (complaint database snapshots, Ask CFPB content) rather than depending on real-time API access for core functionality.
- Design the data layer with pluggable sources: CFPB is the primary source, but the architecture should allow supplementing with alternative sources if needed.
- Monitor CFPB API uptime and have degraded-mode functionality when the API is unavailable.

**Detection:** Daily health checks on CFPB API endpoints. Track response time trends and availability.

**Phase:** Phase 2 (data pipeline). Build caching and local mirrors as part of the data pipeline architecture.

---

### Pitfall 12: Plaid Webhook Security and Verification

**What goes wrong:** Plaid webhooks are received but not verified, allowing attackers to send fake webhook events that trigger data refreshes, corrupt item status, or exploit the webhook handler.

**Why it happens:** Developers get webhooks working in sandbox (where verification isn't enforced) and forget to implement verification in production.

**Prevention:**
- Implement Plaid webhook verification using their JWT-based verification scheme from day one.
- Use Plaid's `/webhook_verification_key/get` endpoint to fetch the current signing key.
- Reject any webhook that fails verification. Log rejected attempts for security monitoring.

**Detection:** Security audit of webhook handler. Test with forged webhook payloads.

**Phase:** Phase 2 (Plaid webhooks). Must be in place before any production deployment.

---

### Pitfall 13: Ask CFPB Content Becoming the AI's "Voice"

**What goes wrong:** The AI agent regurgitates Ask CFPB answers verbatim, sounding robotic and institutional rather than conversational and personalized. Users feel like they're reading a government FAQ, not talking to an advocate.

**Why it happens:** RAG retrieval pulls Ask CFPB content and the LLM passes it through with minimal transformation. The system prompt doesn't adequately instruct the AI to synthesize and personalize retrieved content.

**Prevention:**
- System prompt must instruct: "Use retrieved CFPB content as your knowledge base, but respond conversationally. Relate answers to the user's specific financial situation when Plaid data is available."
- Store Ask CFPB content as structured knowledge (key facts, rules, thresholds) rather than raw prose. This forces the AI to construct responses rather than copy them.
- A/B test response styles: verbatim retrieval vs. synthesized personalized responses.

**Detection:** User engagement metrics (do users read full responses?). Sentiment analysis on conversation feedback.

**Phase:** Phase 1 (AI agent system prompt design). Refine in Phase 2 with user feedback.

---

### Pitfall 14: Insufficient Error UX for Bank Connection Failures

**What goes wrong:** Users encounter Plaid Link errors (bank not supported, MFA timeout, credentials changed, OAuth redirect failure) and see generic error messages with no guidance. They assume the app is broken and leave.

**Why it happens:** Plaid Link can fail in dozens of ways. Each failure mode has a different appropriate user response (retry, use different credentials, try a different bank, wait and try later). Developers handle all failures with a single "Something went wrong" message.

**Prevention:**
- Map each Plaid error code to a specific, helpful user message and recovery action.
- `ITEM_LOGIN_REQUIRED`: "Your bank needs you to re-verify. Tap here to reconnect."
- `INSTITUTION_NOT_SUPPORTED`: "This bank isn't supported yet. Try connecting a different account."
- `INSTITUTION_DOWN`: "Your bank's systems are temporarily unavailable. We'll try again automatically."
- `NO_ACCOUNTS`: "We couldn't find any accounts. Make sure you're logging into the right bank."
- Provide a "manual entry" fallback for critical features that don't strictly require Plaid.

**Detection:** Track Plaid Link error rates by error code. Monitor abandonment rate after errors.

**Phase:** Phase 2 (Plaid integration UX). Error handling should be designed alongside the happy path.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| AI Agent (Phase 1) | Hallucination of financial facts | Citation-grounded architecture, structured tool calls for all data |
| AI Agent (Phase 1) | Regulatory line crossing into financial advice | System prompt constraints, content filtering, disclaimer layer |
| AI Agent (Phase 1) | Context window overflow | Pre-computed summaries, tiered context strategy, on-demand tool calls |
| Plaid Integration (Phase 2) | Token lifecycle failures | Item health tracking model, webhook-driven sync, re-link UX |
| Plaid Integration (Phase 2) | Sandbox-production data divergence | Early move to Development environment, robust normalization |
| Plaid Integration (Phase 2) | Permission scope creep | Start with transactions only, progressive product addition |
| CFPB Data Pipeline (Phase 2) | API rate limits and pagination | Caching layer, background pre-computation, aggregation endpoints |
| CFPB Data Pipeline (Phase 2) | Complaint submission assumption | Validate submission mechanism before committing to timeline |
| Well-Being Score (Phase 2) | Methodology misapplication | Use exact CFPB IRT scoring, separate validated vs. proprietary scores |
| Security (all phases) | Inadequate encryption of financial data | App-level encryption, never store raw account numbers, audit logging |
| Complaint Flow (Phase 3) | No public submission API | Build as guided document preparation, research partner channels |

## Sources

- Plaid API documentation (plaid.com/docs) -- error handling, webhooks, Link best practices, product scoping: MEDIUM confidence (from training data, not live-verified)
- CFPB API documentation (consumerfinance.gov) -- complaint database API, Financial Well-Being Scale scoring guide: MEDIUM confidence (from training data)
- LLM hallucination research and financial AI best practices: MEDIUM confidence (well-established in literature but specific patterns from training data)
- Regulatory guidance (SEC, FINRA) on financial advice boundaries: MEDIUM confidence (established legal framework, but specific application to AI advocacy tools is evolving)
- Note: WebSearch and WebFetch were unavailable during this research. All findings are based on training knowledge and should be verified against current documentation before implementation.
