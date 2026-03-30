# Requirements: FinAlly

**Defined:** 2026-03-15
**Core Value:** Every American consumer gets a 24/7 financial advocate that knows their actual financial situation and fights for them

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Authentication & Security

- [x] **AUTH-01**: User can sign up and log in via Google or Apple OAuth
- [x] **AUTH-02**: User can enable multi-factor authentication on their account
- [x] **AUTH-03**: All financial data is encrypted at rest using AES-256-GCM
- [x] **AUTH-04**: All data transmitted over TLS 1.3
- [x] **AUTH-05**: Plaid access tokens are encrypted with application-level encryption, never logged or sent to client

### Financial Checkup & Scoring

- [x] **SCORE-01**: User can complete CFPB's 10-question Financial Well-Being assessment without connecting a bank account
- [x] **SCORE-02**: User receives a 0-100 well-being score using CFPB's IRT-based scoring methodology (not simple summation)
- [x] **SCORE-03**: User can see how their score compares to national benchmarks by age, income, and education level
- [x] **SCORE-04**: User's well-being score updates continuously based on Plaid financial data after bank connection
- [x] **SCORE-05**: User sees personalized issue surfacing based on their checkup results before being asked to connect bank

### CFPB Data Pipeline

- [x] **DATA-01**: System ingests and indexes Ask CFPB Q&A articles for RAG retrieval
- [x] **DATA-02**: System queries CFPB Consumer Complaint Database via live API (14M+ complaints)
- [x] **DATA-03**: System ingests HMDA mortgage disclosure data for mortgage-related workflows
- [x] **DATA-04**: System ingests credit card agreement terms and conditions for product comparisons
- [x] **DATA-05**: System ingests CFPB Financial Well-Being Survey data for national benchmark calculations
- [x] **DATA-06**: System ingests nonbank registry data for misbehavior context

### AI Agent

- [x] **AGENT-01**: User can ask financial questions in natural language and receive answers grounded in CFPB data
- [x] **AGENT-02**: AI responses include citations to specific CFPB sources (Ask CFPB articles, regulations, complaint data)
- [x] **AGENT-03**: AI agent uses tool calling to access Plaid data, CFPB knowledge, detection results, and workflow state
- [x] **AGENT-04**: AI agent never provides directive financial advice ("you should") — frames all output as advocacy and information
- [x] **AGENT-05**: AI agent personalizes responses using user's connected financial data when available

### Plaid Financial Data

- [x] **PLAID-01**: User can connect bank accounts via Plaid Link with clear explanation of what data is accessed
- [x] **PLAID-02**: User can see all connected account balances grouped by institution and account type
- [x] **PLAID-03**: User can view and search categorized transaction history across all connected accounts
- [x] **PLAID-04**: System handles Plaid webhook events for transaction updates and item health changes
- [x] **PLAID-05**: User can disconnect any linked account and delete associated data
- [x] **PLAID-06**: System handles Plaid re-authentication gracefully when banks force token refresh

### Misbehavior Detection

- [x] **DETECT-01**: System scans transactions for excessive fees (overdraft, hidden charges, unusual fee patterns) compared to industry norms
- [x] **DETECT-02**: System analyzes user's APR and rates against current market averages and flags unfavorable terms
- [x] **DETECT-03**: System identifies suspicious patterns (unauthorized charges, duplicate billing, unexplained debits)
- [x] **DETECT-04**: System flags potential compliance violations (TILA, FCRA, FDCPA) based on transaction patterns and account terms
- [x] **DETECT-05**: User receives in-app alerts when misbehavior is detected with clear explanation of the issue
- [x] **DETECT-06**: User can view all detected issues in a prioritized issues dashboard

### Company Intelligence

- [x] **COMPANY-01**: User can look up any financial company's CFPB complaint report card
- [x] **COMPANY-02**: Report card shows complaint volume, resolution rates, timely response rates, and common complaint categories
- [x] **COMPANY-03**: Report card compares company metrics against industry averages
- [x] **COMPANY-04**: User's connected institutions are automatically scored with their report card data

### Complaint Advocacy

- [x] **COMPLAINT-01**: User can initiate a complaint from any detected issue with one click
- [x] **COMPLAINT-02**: AI drafts complaint narrative using detected issue details, Plaid transaction evidence, and relevant regulations
- [x] **COMPLAINT-03**: User can review and edit the AI-drafted complaint before submission
- [x] **COMPLAINT-04**: System provides step-by-step guidance through CFPB's complaint portal submission process
- [x] **COMPLAINT-05**: User can track complaint status and receive updates on company response
- [x] **COMPLAINT-06**: System suggests escalation paths when companies fail to respond or resolve unsatisfactorily

### Guided Workflows

- [x] **WORKFLOW-01**: User can access a "Disputing Charges" workflow that assembles Plaid evidence and guides through dispute process
- [x] **WORKFLOW-02**: User can access a "Choosing a Credit Card" workflow that compares cards using CFPB agreement data and complaint rates
- [x] **WORKFLOW-03**: User can access a "Buying a House" workflow that uses HMDA data and user's financial profile for mortgage guidance
- [x] **WORKFLOW-04**: Each workflow pulls relevant data from user's Plaid accounts and CFPB datasets to personalize steps
- [x] **WORKFLOW-05**: Each workflow shows progress and allows saving/resuming

### Product Recommendations

- [x] **RECS-01**: User can see product recommendations ranked by consumer outcomes (complaint rates, fee structures) not affiliate commissions
- [x] **RECS-02**: Recommendations are personalized based on user's financial profile from Plaid data
- [x] **RECS-03**: Each recommendation shows the company's CFPB complaint report card alongside product features
- [x] **RECS-04**: System explicitly discloses that recommendations are advocacy-based, not commission-based

### Design & Trust

- [x] **DESIGN-01**: All interfaces follow clean, professional design language that prioritizes clarity and trust
- [x] **DESIGN-02**: Dashboard layouts are uncluttered with clear visual hierarchy and trust signals
- [x] **DESIGN-03**: Mobile-responsive design works seamlessly on phones and tablets
- [x] **DESIGN-04**: All financial data displays use clear formatting (currency, percentages, dates) with no ambiguity

## v2 Requirements

### Notifications

- **NOTIF-01**: User receives email alerts for detected misbehavior
- **NOTIF-02**: User receives email updates on complaint status changes
- **NOTIF-03**: User can configure notification preferences (in-app, email, frequency)

### Proactive Monitoring

- **MONITOR-01**: System detects recurring fee increases over time
- **MONITOR-02**: System identifies subscription creep (new recurring charges)
- **MONITOR-03**: System provides predictive cash flow projections

### Additional Workflows

- **WORKFLOW-06**: Auto loan comparison workflow
- **WORKFLOW-07**: Student loan management workflow
- **WORKFLOW-08**: Retirement planning workflow

### Evidence Export

- **EVIDENCE-01**: System generates PDF evidence packages for complaints and disputes
- **EVIDENCE-02**: Evidence includes transaction records, fee history, rate comparisons, relevant regulations

## Out of Scope

| Feature | Reason |
|---------|--------|
| Financial advice / investment recommendations | Regulatory liability -- FinAlly is advocacy, not advisory. Crossing this line invites SEC/FINRA scrutiny |
| Money movement / payment initiation | Requires money transmitter licenses. Read-only Plaid access only |
| Credit score monitoring | Credit Karma owns this space. Focus on well-being score instead |
| Budgeting tools / envelope system | YNAB, Monarch own budgeting. Surface spending as context for advocacy only |
| Social features / sharing | Financial data is private. Antithetical to trust-first positioning |
| Gamification (badges, streaks) | Trivializes serious financial advocacy |
| Real-time stock/crypto tracking | Out of domain. Consumer finance advocacy, not trading |
| Native mobile apps | Web-first for v1. Mobile-responsive web instead |
| White-label / B2B deployment | Conflicts with advocating against companies. Individual consumers only |
| Affiliate-driven recommendations | Destroys trust. Recommendations ranked by consumer outcomes only |
| Automated CFPB complaint submission | No public API exists. Guided portal submission instead |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1: Foundation | Complete |
| AUTH-02 | Phase 1: Foundation | Complete |
| AUTH-03 | Phase 1: Foundation | Complete |
| AUTH-04 | Phase 1: Foundation | Complete |
| AUTH-05 | Phase 1: Foundation | Complete |
| DATA-01 | Phase 1: Foundation | Complete |
| DATA-02 | Phase 1: Foundation | Complete |
| DATA-03 | Phase 1: Foundation | Complete |
| DATA-04 | Phase 1: Foundation | Complete |
| DATA-05 | Phase 1: Foundation | Complete |
| DATA-06 | Phase 1: Foundation | Complete |
| DESIGN-01 | Phase 1: Foundation | Complete |
| DESIGN-02 | Phase 1: Foundation | Complete |
| DESIGN-03 | Phase 1: Foundation | Complete |
| DESIGN-04 | Phase 1: Foundation | Complete |
| SCORE-01 | Phase 2: Financial Checkup | Complete |
| SCORE-02 | Phase 2: Financial Checkup | Complete |
| SCORE-03 | Phase 2: Financial Checkup | Complete |
| SCORE-04 | Phase 2: Financial Checkup | Complete |
| SCORE-05 | Phase 2: Financial Checkup | Complete |
| AGENT-01 | Phase 2: Financial Checkup | Complete |
| AGENT-02 | Phase 2: Financial Checkup | Complete |
| AGENT-03 | Phase 2: Financial Checkup | Complete |
| AGENT-04 | Phase 2: Financial Checkup | Complete |
| AGENT-05 | Phase 2: Financial Checkup | Complete |
| PLAID-01 | Phase 3: Connected Accounts | Complete |
| PLAID-02 | Phase 3: Connected Accounts | Complete |
| PLAID-03 | Phase 3: Connected Accounts | Complete |
| PLAID-04 | Phase 3: Connected Accounts | Complete |
| PLAID-05 | Phase 3: Connected Accounts | Complete |
| PLAID-06 | Phase 3: Connected Accounts | Complete |
| DETECT-01 | Phase 4: Intelligence | Complete |
| DETECT-02 | Phase 4: Intelligence | Complete |
| DETECT-03 | Phase 4: Intelligence | Complete |
| DETECT-04 | Phase 4: Intelligence | Complete |
| DETECT-05 | Phase 4: Intelligence | Complete |
| DETECT-06 | Phase 4: Intelligence | Complete |
| COMPANY-01 | Phase 4: Intelligence | Complete |
| COMPANY-02 | Phase 4: Intelligence | Complete |
| COMPANY-03 | Phase 4: Intelligence | Complete |
| COMPANY-04 | Phase 4: Intelligence | Complete |
| COMPLAINT-01 | Phase 5: Advocacy | Complete |
| COMPLAINT-02 | Phase 5: Advocacy | Complete |
| COMPLAINT-03 | Phase 5: Advocacy | Complete |
| COMPLAINT-04 | Phase 5: Advocacy | Complete |
| COMPLAINT-05 | Phase 5: Advocacy | Complete |
| COMPLAINT-06 | Phase 5: Advocacy | Complete |
| RECS-01 | Phase 5: Advocacy | Complete |
| RECS-02 | Phase 5: Advocacy | Complete |
| RECS-03 | Phase 5: Advocacy | Complete |
| RECS-04 | Phase 5: Advocacy | Complete |
| WORKFLOW-01 | Phase 6: Guided Workflows | Complete |
| WORKFLOW-02 | Phase 6: Guided Workflows | Complete |
| WORKFLOW-03 | Phase 6: Guided Workflows | Complete |
| WORKFLOW-04 | Phase 6: Guided Workflows | Complete |
| WORKFLOW-05 | Phase 6: Guided Workflows | Complete |

**Coverage:**
- v1 requirements: 56 total
- Mapped to phases: 56
- Unmapped: 0

---
*Requirements defined: 2026-03-15*
*Last updated: 2026-03-15 after roadmap creation*
