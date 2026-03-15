# Phase 2: Financial Checkup - Research

**Researched:** 2026-03-15
**Domain:** CFPB Financial Well-Being Assessment + AI Agent with Tool Calling
**Confidence:** HIGH

## Summary

Phase 2 has two major technical domains: (1) implementing the CFPB Financial Well-Being Scale with IRT-based scoring, and (2) building an AI chat agent using Vercel AI SDK v6 with Anthropic Claude and tool calling for CFPB data access. Both domains build on Phase 1 infrastructure -- the well-being benchmark data already seeded in the database, the Ask CFPB RAG embeddings pipeline, the CFPB complaint API client, and the existing auth/session system.

The CFPB well-being assessment is a well-documented, publicly available 10-question instrument with published IRT scoring lookup tables. The scoring is NOT simple summation -- raw scores must be converted through a lookup table that accounts for respondent age group (18-61 vs 62+) and administration mode (self-administered vs read aloud). Since this is a web app, the "self-administered" column applies universally.

The AI agent leverages AI SDK v6's `streamText` with tool calling on the server side and `useChat` with `sendMessage` on the client side. The project already has `ai@^6.0.116` installed. It needs `@ai-sdk/anthropic` added for Claude model access (currently only `@ai-sdk/openai` is installed for embeddings).

**Primary recommendation:** Implement the assessment as a client-side state machine with server-side IRT scoring, and the chat agent as a dedicated `/chat` route using AI SDK v6 `streamText` with custom tools for CFPB knowledge base RAG and complaint data lookup.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- One question at a time -- Typeform-style focused flow with progress bar at top
- Centered card layout with large text -- question dominates the screen, answer options as full-width vertical stacked buttons below
- CFPB's 5-point Likert scales rendered as vertical stacked buttons (not slider, not horizontal row)
- Assessment works without signup -- "try before signup" per Phase 1 decision
- Signup prompted after showing score, to save results and get personalized recommendations (score shown freely)
- Large bold 0-100 number inside a colored circular gauge/ring -- color shifts red to yellow to green based on score
- Benchmark comparison: simple peer average format -- "You scored 67. People your age average 58." User picks which demographic to compare (age, income, education)
- Personalized issue surfacing via 2-3 insight cards below the score -- actionable, not preachy. Each links to relevant CFPB article
- Integrated chat prompt at bottom of results based on user's weakest area -- pre-populated suggested question
- Dedicated full page at its own route (/chat) -- first-class feature, not a widget or panel
- Knowledgeable advocate tone -- direct, factual, on the user's side
- CFPB citations displayed as source cards after each response -- Perplexity AI style
- AI agent NEVER provides directive financial advice ("you should") -- frames all output as advocacy and information
- Personalized suggested questions based on checkup results, not static categories
- Agent uses tool calling to access CFPB knowledge base (Ask CFPB RAG, complaint data)
- Results page is a scroll-down progression: score, insight cards, chat prompt
- Clicking the chat prompt opens /chat with the suggested question pre-filled, agent starts responding immediately
- Agent always has access to user's checkup results during conversation
- Non-signed-up visitors get 3-5 free agent messages after taking the quiz, then signup prompt

### Claude's Discretion
- Exact animation/transition for question cards
- Progress bar design details
- Specific color values for the score gauge gradient
- Loading states and error handling for AI responses
- Exact number of free messages before signup gate (3-5 range)
- How chat history is stored/retrieved for signed-in users
- Mobile responsive layout adjustments

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| SCORE-01 | User can complete CFPB's 10-question Financial Well-Being assessment without connecting a bank account | 10 questions documented, Likert scales defined, client-side flow patterns researched |
| SCORE-02 | User receives a 0-100 well-being score using CFPB's IRT-based scoring methodology (not simple summation) | IRT lookup table documented with age-group columns, reverse-coded items identified |
| SCORE-03 | User can see how their score compares to national benchmarks by age, income, and education level | Benchmark data already seeded in `wellBeingSurvey` table (17 demographic records) |
| SCORE-04 | User's well-being score updates continuously based on Plaid financial data after bank connection | Deferred to Phase 3 -- schema should accommodate future Plaid-linked scoring but implementation is not this phase |
| SCORE-05 | User sees personalized issue surfacing based on their checkup results before being asked to connect bank | Insight card generation based on weak areas (reverse-coded items scoring low), linked to CFPB articles via RAG |
| AGENT-01 | User can ask financial questions in natural language and receive answers grounded in CFPB data | AI SDK v6 streamText + tool calling for Ask CFPB RAG retrieval documented |
| AGENT-02 | AI responses include citations to specific CFPB sources | RAG pipeline returns article URLs; source cards rendered from tool results |
| AGENT-03 | AI agent uses tool calling to access CFPB knowledge base and personalizes responses when financial data available | Tool definitions for searchCfpbKnowledge, lookupComplaints, getUserCheckupResults documented |
| AGENT-04 | AI agent never provides directive financial advice -- frames all output as advocacy and information | System prompt engineering with advocacy guardrails |
| AGENT-05 | AI agent personalizes responses using user's connected financial data when available | Tool for accessing checkup results; Plaid data tools deferred to Phase 3 |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| ai | ^6.0.116 | AI SDK core (streamText, tool, useChat) | Already installed; provides streaming, tool calling, message protocols |
| @ai-sdk/anthropic | latest | Claude model provider | Needed for Claude chat model; project uses Anthropic per CLAUDE.md |
| @ai-sdk/react | (bundled with ai) | useChat hook | Client-side chat state management |
| @ai-sdk/openai | ^3.0.41 | Embedding model only | Already installed; used for RAG embeddings, NOT for chat |
| zod | ^4.3.6 | Tool input schemas | Already installed; AI SDK v6 uses `inputSchema` with Zod |
| drizzle-orm | ^0.45.1 | Database queries | Already installed; checkup results, chat history, benchmarks |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next (App Router) | 16.1.6 | API routes, server components | Already installed; /api/chat route, /checkup and /chat pages |
| shadcn/ui | ^4.0.8 | UI components (buttons, cards, progress) | Already installed; assessment cards, result display |
| lucide-react | ^0.577.0 | Icons | Already installed; UI icons for cards and chat |
| tailwind | ^4 | Styling | Already installed; all UI styling |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| @ai-sdk/anthropic for chat | @ai-sdk/openai for chat | Project specifies Anthropic Claude; OpenAI only for embeddings |
| Static IRT lookup table | IRT scoring library | Lookup table is simpler, more accurate to CFPB methodology, no external dependency |
| Custom circular gauge | recharts/d3 | SVG gauge is simple enough to hand-code; no need for charting library |

**Installation:**
```bash
npm install @ai-sdk/anthropic
```

## Architecture Patterns

### Recommended Project Structure
```
src/
  features/
    checkup/                    # Financial well-being assessment feature
      components/
        assessment-flow.tsx     # Typeform-style question flow (client component)
        question-card.tsx       # Single question display with Likert buttons
        progress-bar.tsx        # Assessment progress indicator
        score-gauge.tsx         # Circular 0-100 score display
        benchmark-compare.tsx   # Demographic comparison selector + display
        insight-card.tsx        # Personalized issue card with CFPB link
        results-page.tsx        # Full results layout (score + insights + chat prompt)
      lib/
        questions.ts            # 10 CFPB questions, response options, scoring config
        scoring.ts              # IRT lookup table + scoring logic
        insights.ts             # Issue surfacing logic from weak areas
      actions/
        submit-assessment.ts    # Server action: score + save results
        get-benchmarks.ts       # Server action: fetch demographic benchmarks
    chat/                       # AI agent feature
      components/
        chat-page.tsx           # Full-page chat interface (client component)
        message-bubble.tsx      # User/assistant message display
        source-card.tsx         # Perplexity-style CFPB citation card
        suggested-questions.tsx # Personalized question chips
        chat-input.tsx          # Message input with send button
      lib/
        tools.ts                # Tool definitions (CFPB RAG, complaints, checkup)
        system-prompt.ts        # Advocacy tone + guardrails
        message-limit.ts        # Free message gating for non-signed-up users
  shared/
    db/schema/
      checkup.ts                # New: assessment results + chat history tables
  app/
    (public)/
      checkup/page.tsx          # Assessment entry point (no auth required)
      checkup/results/page.tsx  # Results display (no auth required)
    (auth)/
      chat/page.tsx             # Chat page (works without auth, gated after N messages)
    api/
      chat/route.ts             # AI SDK streaming endpoint
      checkup/route.ts          # Assessment submission endpoint
```

### Pattern 1: Typeform-Style Assessment Flow
**What:** Client-side state machine managing question progression, with server-side scoring on submit
**When to use:** For the 10-question assessment
**Example:**
```typescript
// src/features/checkup/components/assessment-flow.tsx
'use client';

import { useState } from 'react';
import { QUESTIONS } from '../lib/questions';
import { QuestionCard } from './question-card';
import { ProgressBar } from './progress-bar';

export function AssessmentFlow() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<number[]>([]);

  function handleAnswer(value: number) {
    const updated = [...responses, value];
    setResponses(updated);

    if (currentIndex < QUESTIONS.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      // Submit all responses to server for IRT scoring
      submitAssessment(updated);
    }
  }

  return (
    <div className="flex flex-col items-center min-h-screen justify-center">
      <ProgressBar current={currentIndex + 1} total={QUESTIONS.length} />
      <QuestionCard
        question={QUESTIONS[currentIndex]}
        onAnswer={handleAnswer}
      />
    </div>
  );
}
```

### Pattern 2: AI SDK v6 Chat with Tool Calling
**What:** Server-side streamText with custom tools, client-side useChat with source card rendering
**When to use:** For the /chat page and /api/chat route
**Example:**
```typescript
// src/app/api/chat/route.ts
import { streamText, convertToModelMessages, UIMessage, tool } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import { searchCfpbKnowledge } from '@/features/chat/lib/tools';
import { getSystemPrompt } from '@/features/chat/lib/system-prompt';

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages, checkupResults }: {
    messages: UIMessage[];
    checkupResults?: { score: number; weakAreas: string[] };
  } = await req.json();

  const result = streamText({
    model: anthropic('claude-sonnet-4-5-20250514'),
    system: getSystemPrompt(checkupResults),
    messages: await convertToModelMessages(messages),
    tools: {
      searchCfpbKnowledge: tool({
        description: 'Search CFPB Ask CFPB knowledge base for consumer finance information',
        inputSchema: z.object({
          query: z.string().describe('The financial question or topic to search for'),
        }),
        execute: async ({ query }) => {
          // Uses existing RAG pipeline from Phase 1
          const results = await searchCfpbKnowledge(query);
          return results;
        },
      }),
      lookupComplaints: tool({
        description: 'Look up consumer complaints against a financial company',
        inputSchema: z.object({
          company: z.string().describe('Company name to look up'),
        }),
        execute: async ({ company }) => {
          // Uses existing CFPB client from Phase 1
          const data = await lookupComplaints(company);
          return data;
        },
      }),
    },
    stopWhen: stepCountIs(3),
  });

  return result.toUIMessageStreamResponse();
}
```

```typescript
// src/features/chat/components/chat-page.tsx
'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState } from 'react';

export function ChatPage({ initialQuestion, checkupResults }: Props) {
  const [input, setInput] = useState(initialQuestion ?? '');
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
      body: { checkupResults },
    }),
  });

  const isLoading = status === 'submitted' || status === 'streaming';

  return (
    <div className="flex flex-col h-screen">
      <div className="flex-1 overflow-y-auto">
        {messages.map(msg => (
          <div key={msg.id}>
            {msg.parts.map((part, i) => {
              if (part.type === 'text') return <p key={i}>{part.text}</p>;
              if (part.type === 'tool-searchCfpbKnowledge' && part.state === 'output-available') {
                return <SourceCards key={i} sources={part.output} />;
              }
              return null;
            })}
          </div>
        ))}
      </div>
      <form onSubmit={e => {
        e.preventDefault();
        if (input.trim()) { sendMessage({ text: input }); setInput(''); }
      }}>
        <input value={input} onChange={e => setInput(e.target.value)} disabled={isLoading} />
      </form>
    </div>
  );
}
```

### Pattern 3: Server Action for IRT Scoring
**What:** Server-side scoring keeps the IRT lookup table secure and ensures consistent results
**When to use:** When user completes the 10-question assessment
**Example:**
```typescript
// src/features/checkup/actions/submit-assessment.ts
'use server';

import { computeIRTScore } from '../lib/scoring';
import { generateInsights } from '../lib/insights';
import { db } from '@/shared/db';
import { checkupResults } from '@/shared/db/schema/checkup';
import { auth } from '@/shared/lib/auth';

export async function submitAssessment(responses: number[], ageGroup: '18-61' | '62+') {
  const score = computeIRTScore(responses, ageGroup);
  const insights = await generateInsights(responses, score);

  // Save if user is authenticated
  const session = await auth();
  if (session?.user?.id) {
    await db.insert(checkupResults).values({
      userId: session.user.id,
      responses: JSON.stringify(responses),
      score,
      ageGroup,
      insights: JSON.stringify(insights),
    });
  }

  return { score, insights };
}
```

### Anti-Patterns to Avoid
- **Client-side IRT scoring:** Keep the lookup table server-side. Client should only collect responses, server computes score.
- **Simple summation instead of IRT:** The CFPB explicitly states IRT scoring is required. Raw sums are NOT valid scores.
- **Importing between feature modules:** checkup and chat features must NOT import from each other. Share data through the database or pass via props/URL params.
- **Using `handleSubmit` or `append` from useChat:** These are v5 API. AI SDK v6 uses `sendMessage`.
- **Using `parameters` in tool definitions:** AI SDK v6 uses `inputSchema` with Zod schemas.
- **Using `maxSteps` in streamText:** AI SDK v6 uses `stopWhen: stepCountIs(N)`.
- **Using `toDataStreamResponse`:** AI SDK v6 uses `toUIMessageStreamResponse`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| IRT scoring algorithm | Custom IRT model | Static lookup table from CFPB | CFPB provides exact lookup tables; building IRT from scratch would be error-prone and unnecessary |
| Chat streaming protocol | Custom SSE/WebSocket | AI SDK v6 `streamText` + `toUIMessageStreamResponse` | Handles backpressure, tool call interleaving, message formatting |
| Tool call lifecycle | Custom tool execution loop | AI SDK v6 `tool()` with `execute` + `stopWhen` | Handles multi-step tool calls, streaming, error recovery |
| Embedding similarity search | Custom vector search | Existing `searchSimilar()` from Phase 1 embeddings.ts | Already implemented with pgvector cosine distance |
| Circular SVG gauge | External charting library | Hand-coded SVG with `stroke-dashoffset` | Simple enough for SVG; no need for heavy charting dependency |

**Key insight:** The CFPB assessment scoring is a solved problem with published lookup tables. The AI chat agent is a solved problem with AI SDK v6's tool calling. Neither requires custom low-level implementation.

## Common Pitfalls

### Pitfall 1: Simple Score Summation
**What goes wrong:** Adding up Likert responses (0-4) and presenting that as the score. CFPB scores range 14-95 via IRT, not 0-40.
**Why it happens:** Developers skip the IRT lookup table step.
**How to avoid:** Always convert raw sum through the IRT lookup table. Include age group in the conversion. Validate that outputs fall in the 14-95 range.
**Warning signs:** Scores below 14 or above 95; scores that don't match the CFPB's own online tool.

### Pitfall 2: Forgetting Reverse-Coded Items
**What goes wrong:** All items scored in the same direction, producing incorrect raw sums.
**Why it happens:** 6 of 10 questions are negatively framed (items 3, 5, 6, 7, 9, 10) where "Completely"/"Always" = 0, not 4.
**How to avoid:** Mark items as positive or negative in the question config. For positive items: Completely=4, Not at all=0. For negative items: Completely=0, Not at all=4.
**Warning signs:** High scores for respondents who answered negatively on most questions.

### Pitfall 3: AI SDK v5 API Usage
**What goes wrong:** Using deprecated v5 API patterns that don't exist in v6.
**Why it happens:** Most online tutorials and training data reference v5.
**How to avoid:** Follow the v6 patterns documented in this research. Key v6 changes:
- `sendMessage({ text: "..." })` not `handleSubmit`/`append`
- `status` not `isLoading` -- check `status === 'submitted' || status === 'streaming'`
- `inputSchema` not `parameters` in tool definitions
- `stopWhen: stepCountIs(3)` not `maxSteps: 3`
- `toUIMessageStreamResponse()` not `toDataStreamResponse()`
- `convertToModelMessages(messages)` to convert UIMessages to model format
- Manage input state yourself with `useState` -- no `input`/`handleInputChange`
**Warning signs:** TypeScript errors on `handleSubmit`, `append`, `isLoading`, `parameters`.

### Pitfall 4: Crossing the Advice Line
**What goes wrong:** AI agent says "you should invest in..." or "I recommend you open a..." which constitutes financial advice.
**Why it happens:** Default LLM behavior leans toward helpfulness that crosses into advice.
**How to avoid:** Strong system prompt guardrails. Use phrases like "CFPB suggests...", "Consumers in your situation often...", "You might consider looking into...". Never use "you should", "I recommend", "you must".
**Warning signs:** Directive language in agent responses; responses that sound like a financial advisor.

### Pitfall 5: RAG Tool Not Returning Citable Sources
**What goes wrong:** Agent gives correct information but without source URLs, making it impossible to render Perplexity-style citation cards.
**Why it happens:** The tool returns only text chunks without article metadata.
**How to avoid:** The searchCfpbKnowledge tool must return both the relevant text AND the article URL, title, and preview from the `askCfpbArticles` table. Join embeddings results with articles table.
**Warning signs:** Agent text mentions CFPB but no source cards render below the response.

### Pitfall 6: Not Gating Free Messages
**What goes wrong:** Unauthenticated users get unlimited chat access, consuming API credits.
**Why it happens:** Message counting not implemented for anonymous sessions.
**How to avoid:** Track message count in a cookie or session storage for anonymous users. After 3-5 messages, show signup gate. Signed-in users get unlimited access.
**Warning signs:** High API costs from anonymous traffic.

## Code Examples

### CFPB Financial Well-Being Scale Questions
```typescript
// src/features/checkup/lib/questions.ts
// Source: https://www.consumerfinance.gov/consumer-tools/financial-well-being/

export interface Question {
  id: number;
  text: string;
  responseType: 'agreement' | 'frequency';
  isReverseCoded: boolean;
}

export const AGREEMENT_OPTIONS = [
  { label: 'Completely', value: 4 },
  { label: 'Very well', value: 3 },
  { label: 'Somewhat', value: 2 },
  { label: 'Very little', value: 1 },
  { label: 'Not at all', value: 0 },
] as const;

export const FREQUENCY_OPTIONS = [
  { label: 'Always', value: 4 },
  { label: 'Often', value: 3 },
  { label: 'Sometimes', value: 2 },
  { label: 'Rarely', value: 1 },
  { label: 'Never', value: 0 },
] as const;

export const QUESTIONS: Question[] = [
  // Part 1: "How well does this statement describe you or your situation?"
  { id: 1, text: 'I could handle a major unexpected expense', responseType: 'agreement', isReverseCoded: false },
  { id: 2, text: 'I am securing my financial future', responseType: 'agreement', isReverseCoded: false },
  { id: 3, text: 'Because of my money situation, I feel like I will never have the things I want in life', responseType: 'agreement', isReverseCoded: true },
  { id: 4, text: 'I can enjoy life because of the way I\'m managing my money', responseType: 'agreement', isReverseCoded: false },
  { id: 5, text: 'I am just getting by financially', responseType: 'agreement', isReverseCoded: true },
  { id: 6, text: 'I am concerned that the money I have or will save won\'t last', responseType: 'agreement', isReverseCoded: true },

  // Part 2: "How often does this statement apply to you?"
  { id: 7, text: 'Giving a gift for a wedding, birthday or other occasion would put a strain on my finances for the month', responseType: 'frequency', isReverseCoded: true },
  { id: 8, text: 'I have money left over at the end of the month', responseType: 'frequency', isReverseCoded: false },
  { id: 9, text: 'I am behind with my finances', responseType: 'frequency', isReverseCoded: true },
  { id: 10, text: 'My finances control my life', responseType: 'frequency', isReverseCoded: true },
];
```

### IRT Scoring Lookup Table
```typescript
// src/features/checkup/lib/scoring.ts
// Source: CFPB Financial Well-Being Scale User Guide (2015)
// https://www.consumerfinance.gov/data-research/research-reports/financial-well-being-scale/

import { QUESTIONS } from './questions';

/**
 * IRT scoring lookup table for the 10-item CFPB Financial Well-Being Scale.
 * Maps raw summed score (0-40) to IRT-scaled score (0-100).
 * Columns: [self-administered age 18-61, self-administered age 62+]
 *
 * NOTE: These values come from the official CFPB scoring worksheet.
 * The implementer MUST verify these values against the official PDF:
 * https://files.consumerfinance.gov/f/documents/bcfp_fin-well-being_full-scorecard.pdf
 *
 * Partial table shown below (rows 0-21 verified from search results).
 * Complete table (rows 0-40) MUST be extracted from the official scorecard PDF.
 */
const IRT_LOOKUP_10_ITEM: Record<number, { '18-61': number; '62+': number }> = {
  0:  { '18-61': 14, '62+': 14 },
  1:  { '18-61': 19, '62+': 20 },
  2:  { '18-61': 22, '62+': 24 },
  3:  { '18-61': 25, '62+': 26 },
  4:  { '18-61': 27, '62+': 29 },
  5:  { '18-61': 29, '62+': 31 },
  6:  { '18-61': 31, '62+': 33 },
  7:  { '18-61': 32, '62+': 35 },
  8:  { '18-61': 34, '62+': 36 },
  9:  { '18-61': 35, '62+': 38 },
  10: { '18-61': 37, '62+': 39 },
  11: { '18-61': 38, '62+': 41 },
  12: { '18-61': 40, '62+': 42 },
  13: { '18-61': 41, '62+': 44 },
  14: { '18-61': 42, '62+': 45 },
  15: { '18-61': 44, '62+': 46 },
  16: { '18-61': 45, '62+': 48 },
  17: { '18-61': 46, '62+': 49 },
  18: { '18-61': 47, '62+': 50 },
  19: { '18-61': 49, '62+': 52 },
  20: { '18-61': 50, '62+': 53 },
  21: { '18-61': 51, '62+': 54 },
  // IMPORTANT: Rows 22-40 must be extracted from the official scorecard PDF
  // Pattern continues with roughly 1.3-1.5 point increments per raw score
  // Maximum raw score of 40 maps to approximately 95 for 18-61 and 95 for 62+
  // TODO: Complete this table from official CFPB scorecard before implementation
};

/**
 * Compute the IRT-scaled Financial Well-Being score.
 *
 * Steps:
 * 1. For each response, apply reverse coding if needed
 * 2. Sum all coded responses (raw score 0-40)
 * 3. Look up the IRT-scaled score based on age group
 */
export function computeIRTScore(
  responses: number[],
  ageGroup: '18-61' | '62+'
): number {
  if (responses.length !== 10) {
    throw new Error('Expected exactly 10 responses');
  }

  // Step 1 & 2: Code responses and sum
  const rawSum = responses.reduce((sum, response, index) => {
    const question = QUESTIONS[index];
    // For reverse-coded items, flip the scale: 4->0, 3->1, 2->2, 1->3, 0->4
    const coded = question.isReverseCoded ? (4 - response) : response;
    return sum + coded;
  }, 0);

  // Step 3: Lookup IRT score
  const lookup = IRT_LOOKUP_10_ITEM[rawSum];
  if (!lookup) {
    throw new Error(`Invalid raw score: ${rawSum}`);
  }

  return lookup[ageGroup];
}
```

### System Prompt for Advocacy Agent
```typescript
// src/features/chat/lib/system-prompt.ts

interface CheckupContext {
  score: number;
  weakAreas: string[];
}

export function getSystemPrompt(checkup?: CheckupContext | null): string {
  const base = `You are a knowledgeable consumer finance advocate powered by CFPB (Consumer Financial Protection Bureau) data. Your role is to help consumers understand their financial rights and options.

CRITICAL RULES:
1. NEVER give directive financial advice. Never say "you should", "I recommend", or "you must".
2. ALWAYS frame information as advocacy: "CFPB guidance suggests...", "Consumers in similar situations often...", "You might consider looking into..."
3. ALWAYS cite your sources. When you use information from CFPB, include the source URL.
4. You are a consumer reporter on the user's side, not a financial advisor.
5. Be direct and factual. Do not hedge unnecessarily or use filler language.
6. When you find relevant CFPB data, present it clearly with context about what it means for the consumer.

TOOL USAGE:
- Use searchCfpbKnowledge to find relevant CFPB articles and guidance for any financial question.
- Use lookupComplaints to check company complaint records when users mention specific financial institutions.
- Always search before answering to ensure your response is grounded in CFPB data.`;

  if (checkup) {
    return `${base}

USER CONTEXT:
The user recently completed a financial well-being checkup and scored ${checkup.score} out of 100.
Their areas of concern include: ${checkup.weakAreas.join(', ')}.
Personalize your responses based on this context. Reference their score and weak areas when relevant.
Do not repeat their score in every message, but use it to tailor the depth and focus of your answers.`;
  }

  return base;
}
```

### Database Schema for Checkup Results and Chat History
```typescript
// src/shared/db/schema/checkup.ts

import { pgTable, text, timestamp, integer, jsonb, real } from 'drizzle-orm/pg-core';
import { users } from './auth';
import crypto from 'crypto';

export const checkupResults = pgTable('checkup_results', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  responses: jsonb('responses').notNull(), // Array of 10 response values
  rawScore: integer('raw_score').notNull(),
  irtScore: integer('irt_score').notNull(),
  ageGroup: text('age_group').notNull(), // '18-61' or '62+'
  insights: jsonb('insights'), // Generated insight cards
  createdAt: timestamp('created_at').defaultNow(),
});

export const chatConversations = pgTable('chat_conversations', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  checkupResultId: text('checkup_result_id').references(() => checkupResults.id),
  title: text('title'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const chatMessages = pgTable('chat_messages', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  conversationId: text('conversation_id').notNull().references(() => chatConversations.id, { onDelete: 'cascade' }),
  role: text('role').notNull(), // 'user' | 'assistant'
  content: jsonb('content').notNull(), // UIMessage parts format
  createdAt: timestamp('created_at').defaultNow(),
});
```

### RAG Tool Implementation
```typescript
// src/features/chat/lib/tools.ts

import { generateEmbedding, searchSimilar } from '@/features/data-pipeline/lib/embeddings';
import { db } from '@/shared/db';
import { askCfpbArticles } from '@/shared/db/schema/cfpb';
import { searchComplaints } from '@/shared/lib/cfpb-client';
import { eq, inArray } from 'drizzle-orm';

export async function searchCfpbKnowledge(query: string) {
  // Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query);

  // Find similar chunks
  const chunks = await searchSimilar(queryEmbedding, 5);

  // Fetch full article metadata for citations
  const articleIds = [...new Set(chunks.map(c => c.article_id))];
  const articles = await db
    .select()
    .from(askCfpbArticles)
    .where(inArray(askCfpbArticles.id, articleIds));

  const articleMap = new Map(articles.map(a => [a.id, a]));

  return chunks.map(chunk => ({
    text: chunk.chunk_text,
    similarity: chunk.similarity,
    source: {
      title: articleMap.get(chunk.article_id)?.question ?? 'CFPB Article',
      url: articleMap.get(chunk.article_id)?.url ?? '',
      preview: articleMap.get(chunk.article_id)?.preview ?? '',
    },
  }));
}

export async function lookupComplaints(company: string) {
  const data = await searchComplaints({
    search_term: company,
    size: 5,
    sort: 'relevance',
  });

  return {
    totalComplaints: data.hits.total,
    recentComplaints: data.hits.hits.map(h => ({
      product: h._source.product,
      issue: h._source.issue,
      narrative: h._source.complaint_what_happened?.slice(0, 200),
      date: h._source.date_received,
      companyResponse: h._source.company_response,
      timely: h._source.timely,
    })),
  };
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| AI SDK v5 `useChat` with `handleSubmit`/`append` | AI SDK v6 `useChat` with `sendMessage`, `status`, `parts` | AI SDK v6 (2025) | Complete API rewrite; all v5 patterns deprecated |
| `tool({ parameters: z.object({}) })` | `tool({ inputSchema: z.object({}) })` | AI SDK v6 | TypeScript will error on old `parameters` key |
| `streamText` with `maxSteps` | `streamText` with `stopWhen: stepCountIs(N)` | AI SDK v6 | Multi-step tool calling config changed |
| `toDataStreamResponse()` | `toUIMessageStreamResponse()` | AI SDK v6 | New message format with parts support |
| Raw `messages` content string | `messages.parts` array with typed parts | AI SDK v6 | Structured message rendering |

**Deprecated/outdated:**
- `useChat` `input`/`handleInputChange` -- manage with `useState` yourself
- `useChat` `isLoading` -- use `status === 'submitted' || status === 'streaming'`
- `useChat` `handleSubmit`/`append` -- use `sendMessage({ text: "..." })`
- `tool({ parameters })` -- use `tool({ inputSchema })`

## Open Questions

1. **Complete IRT Lookup Table (Rows 22-40)**
   - What we know: Rows 0-21 verified from official CFPB sources. The pattern shows roughly 1.3-1.5 point increments per raw score point.
   - What's unclear: Exact values for raw scores 22-40. The official PDF scorecards are binary and couldn't be extracted via web fetch.
   - Recommendation: During implementation (Wave 0), download the official CFPB scorecard PDF and manually extract the complete table. Alternatively, use the CFPB's own online tool to validate: https://www.consumerfinance.gov/consumer-tools/financial-well-being/

2. **Anthropic Model Selection for Chat**
   - What we know: Project specifies Anthropic Claude. AI SDK v6 supports all Claude models.
   - What's unclear: Which specific model balances cost, speed, and quality for consumer chat.
   - Recommendation: Start with `claude-sonnet-4-5-20250514` for good balance. Can adjust later. Haiku for cost optimization if needed.

3. **SCORE-04: Plaid-linked Score Updates**
   - What we know: This requirement is assigned to Phase 2 but depends on Plaid integration (Phase 3).
   - What's unclear: How much of SCORE-04 to implement now vs later.
   - Recommendation: Design the schema to accommodate Plaid-linked scoring (add a `source` field to checkup_results). Defer actual Plaid integration to Phase 3. Mark SCORE-04 as partially addressed.

4. **Chat History Storage Format**
   - What we know: AI SDK v6 uses UIMessage format with `parts` array. Persistence docs recommend storing in UIMessage format.
   - What's unclear: Whether to store raw UIMessages as JSON or normalize into a relational schema.
   - Recommendation: Store as JSONB in the `content` column of `chatMessages`. The UIMessage format is the source of truth for the frontend; normalizing would add complexity without clear benefit.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 4.1.0 |
| Config file | `/Users/vikramsiwach/cfpb/finally/vitest.config.ts` |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SCORE-01 | 10-question assessment flow completes | unit | `npx vitest run tests/features/checkup/questions.test.ts -t "questions"` | No -- Wave 0 |
| SCORE-02 | IRT scoring produces correct 0-100 scores | unit | `npx vitest run tests/features/checkup/scoring.test.ts -t "IRT"` | No -- Wave 0 |
| SCORE-02 | Reverse-coded items handled correctly | unit | `npx vitest run tests/features/checkup/scoring.test.ts -t "reverse"` | No -- Wave 0 |
| SCORE-03 | Benchmark comparison returns correct demographic data | unit | `npx vitest run tests/features/checkup/benchmarks.test.ts` | No -- Wave 0 |
| SCORE-05 | Insight generation from weak areas | unit | `npx vitest run tests/features/checkup/insights.test.ts` | No -- Wave 0 |
| AGENT-01 | Chat API route returns streaming response | integration | `npx vitest run tests/features/chat/api.test.ts` | No -- Wave 0 |
| AGENT-02 | Tool results include source URLs | unit | `npx vitest run tests/features/chat/tools.test.ts -t "sources"` | No -- Wave 0 |
| AGENT-03 | Tools execute and return structured data | unit | `npx vitest run tests/features/chat/tools.test.ts -t "execute"` | No -- Wave 0 |
| AGENT-04 | System prompt includes advocacy guardrails | unit | `npx vitest run tests/features/chat/system-prompt.test.ts` | No -- Wave 0 |
| AGENT-05 | System prompt includes checkup context when available | unit | `npx vitest run tests/features/chat/system-prompt.test.ts -t "personalize"` | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/features/checkup/questions.test.ts` -- validates question config, response options, reverse coding flags
- [ ] `tests/features/checkup/scoring.test.ts` -- validates IRT lookup, edge cases (score 0, score 40), reverse coding
- [ ] `tests/features/checkup/benchmarks.test.ts` -- validates benchmark query by demographic
- [ ] `tests/features/checkup/insights.test.ts` -- validates insight generation from weak areas
- [ ] `tests/features/chat/tools.test.ts` -- validates RAG search returns sources, complaint lookup returns data
- [ ] `tests/features/chat/system-prompt.test.ts` -- validates advocacy tone, personalization
- [ ] `tests/features/chat/api.test.ts` -- integration test for /api/chat route (mocked LLM)

## Sources

### Primary (HIGH confidence)
- [CFPB Financial Well-Being Scale Tool](https://www.consumerfinance.gov/consumer-tools/financial-well-being/) -- 10 questions confirmed, response options verified
- [CFPB Measure and Score Page](https://www.consumerfinance.gov/consumer-tools/educator-tools/financial-well-being-resources/measure-and-score/) -- scoring methodology, age group differentiation
- [AI SDK Anthropic Provider Docs](https://ai-sdk.dev/providers/ai-sdk-providers/anthropic) -- tool calling, streamText, model configuration
- [AI SDK v6 Chatbot Docs](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot) -- useChat, sendMessage, transport, status
- [AI SDK v6 Tool Usage Docs](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage) -- tool definition, tool parts, execution lifecycle
- [AI SDK v6 Message Persistence](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-message-persistence) -- onFinish, saveChat, loadChat patterns

### Secondary (MEDIUM confidence)
- [CFPB User Guide PDF](https://files.consumerfinance.gov/f/201512_cfpb_financial-well-being-user-guide-scale.pdf) -- referenced for scoring tables (PDF extraction failed)
- [CFPB Technical Report](https://www.consumerfinance.gov/data-research/research-reports/financial-well-being-technical-report/) -- IRT methodology background
- [AI SDK v6 Blog Post](https://vercel.com/blog/ai-sdk-6) -- v6 migration overview

### Tertiary (LOW confidence)
- IRT lookup table rows 22-40 -- extrapolated from pattern but NOT verified from official source. Must be completed from the official CFPB scorecard PDF during implementation.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already installed or well-documented; AI SDK v6 API verified from official docs
- Architecture: HIGH -- follows established project patterns (features/shared separation, Drizzle, App Router)
- CFPB Assessment: HIGH for questions/methodology, MEDIUM for complete IRT table (rows 0-21 verified, 22-40 pending)
- AI Agent: HIGH -- AI SDK v6 tool calling patterns verified from official docs
- Pitfalls: HIGH -- common mistakes documented from official migration guides and CFPB methodology

**Research date:** 2026-03-15
**Valid until:** 2026-04-15 (stable -- CFPB scale unchanged since 2015, AI SDK v6 is current)
