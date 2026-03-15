---
phase: 02-financial-checkup
plan: 03
subsystem: ai, chat, ui
tags: [ai-sdk-v6, anthropic, claude, tool-calling, streaming, rag, cfpb, react, useChat]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: CFPB client, embeddings pipeline, askCfpbArticles schema, auth
  - phase: 02-financial-checkup
    plan: 01
    provides: checkup schema (chatConversations, chatMessages tables)
provides:
  - AI chat agent at /chat with streaming responses and CFPB tool calling
  - searchCfpbKnowledge and lookupComplaints tool implementations
  - Advocacy-guarded system prompt with checkup personalization
  - Perplexity-style source cards for CFPB citations
  - Message limit gating (5 free messages for anonymous users)
  - Full chat UI with message bubbles, suggested questions, auto-send from URL
affects: [03-bank-connection, 04-advocacy]

# Tech tracking
tech-stack:
  added: [@ai-sdk/anthropic, @ai-sdk/react]
  patterns: [AI SDK v6 streamText with tool calling, useChat with DefaultChatTransport, tool parts rendering with type-prefixed matching]

key-files:
  created:
    - finally/src/features/chat/lib/tools.ts
    - finally/src/features/chat/lib/system-prompt.ts
    - finally/src/features/chat/lib/message-limit.ts
    - finally/src/features/chat/components/chat-page.tsx
    - finally/src/features/chat/components/message-bubble.tsx
    - finally/src/features/chat/components/source-card.tsx
    - finally/src/features/chat/components/suggested-questions.tsx
    - finally/src/features/chat/components/chat-input.tsx
    - finally/src/app/api/chat/route.ts
    - finally/src/app/(public)/chat/page.tsx
    - finally/tests/features/chat/tools.test.ts
    - finally/tests/features/chat/system-prompt.test.ts
    - finally/tests/features/chat/message-limit.test.ts
  modified:
    - finally/package.json

key-decisions:
  - "AI SDK v6 tool parts use type: tool-${toolName} not tool-invocation -- cast to generic shape for rendering"
  - "In-memory message count store for anonymous users -- adequate for serverless gating combined with cookie tracking"
  - "Message limit of 5 free messages (upper end of 3-5 range) for better user experience before signup gate"

patterns-established:
  - "AI SDK v6 API route: streamText + tool() with inputSchema + stepCountIs + toUIMessageStreamResponse"
  - "AI SDK v6 client: useChat with DefaultChatTransport, sendMessage({ text }), status-based loading"
  - "Tool result rendering: check part.type.startsWith('tool-') then cast to generic shape for output access"

requirements-completed: [AGENT-01, AGENT-02, AGENT-03, AGENT-04, AGENT-05]

# Metrics
duration: 5min
completed: 2026-03-15
---

# Phase 2 Plan 03: Chat Agent Summary

**AI chat agent with CFPB RAG tool calling, advocacy guardrails, Perplexity-style source cards, and anonymous message gating at /chat**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-15T20:03:17Z
- **Completed:** 2026-03-15T20:08:36Z
- **Tasks:** 2 (1 TDD, 1 standard)
- **Files modified:** 14

## Accomplishments
- AI chat agent with streaming responses using Anthropic Claude via AI SDK v6 streamText and tool calling
- Two CFPB tools: searchCfpbKnowledge (RAG embedding search + article metadata) and lookupComplaints (complaint API lookup)
- System prompt with strict advocacy guardrails (banned phrases: "you should", "I recommend", "you must") and checkup personalization
- Full-page /chat UI with Perplexity-style source cards, message bubbles, typing indicator, suggested questions
- Pre-filled question from URL param auto-sends on mount (links from checkup results page)
- Anonymous message gating after 5 free messages with signup prompt
- 9 chat-specific tests + 104 total tests passing, build clean

## Task Commits

Each task was committed atomically (TDD: test then feat):

1. **Task 1: Chat tools, system prompt, and API route**
   - `f1f2790` (test) - Failing tests for tools, system prompt, message limit
   - `7e4b620` (feat) - Tools, system prompt, message limit, API route implementation
2. **Task 2: Chat UI components and page route**
   - `e4dab65` (feat) - Source cards, message bubbles, chat page, /chat route

## Files Created/Modified
- `finally/src/features/chat/lib/tools.ts` - searchCfpbKnowledge and lookupComplaints tool implementations
- `finally/src/features/chat/lib/system-prompt.ts` - Advocacy-guarded system prompt with checkup personalization
- `finally/src/features/chat/lib/message-limit.ts` - Free message counter (5 limit) for anonymous users
- `finally/src/app/api/chat/route.ts` - AI SDK v6 streaming endpoint with tool calling and message gating
- `finally/src/features/chat/components/chat-page.tsx` - Full-page chat interface with useChat, auto-send, gating
- `finally/src/features/chat/components/message-bubble.tsx` - User/assistant message rendering with tool result display
- `finally/src/features/chat/components/source-card.tsx` - Perplexity-style CFPB citation cards
- `finally/src/features/chat/components/suggested-questions.tsx` - Clickable question chips for empty state
- `finally/src/features/chat/components/chat-input.tsx` - Textarea with send button and disclaimer
- `finally/src/app/(public)/chat/page.tsx` - Server component route under public layout
- `finally/tests/features/chat/tools.test.ts` - Tool implementation tests with mocked embeddings/db
- `finally/tests/features/chat/system-prompt.test.ts` - System prompt advocacy guardrails tests
- `finally/tests/features/chat/message-limit.test.ts` - Message counting and limit tests
- `finally/package.json` - Added @ai-sdk/anthropic, @ai-sdk/react

## Decisions Made
- AI SDK v6 tool parts use `type: 'tool-${toolName}'` format (not `tool-invocation` from v5); used generic cast for rendering
- In-memory message count store for anonymous users -- combined with cookie-based session ID provides adequate gating
- Set FREE_MESSAGE_LIMIT to 5 (upper end of 3-5 range) for better UX before signup gate
- Installed @ai-sdk/react separately (not bundled with ai package in this version)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Installed missing @ai-sdk/react dependency**
- **Found during:** Task 2 (build verification)
- **Issue:** @ai-sdk/react not installed; build failed with "Can't resolve '@ai-sdk/react'"
- **Fix:** `npm install @ai-sdk/react`
- **Files modified:** package.json, package-lock.json
- **Verification:** Build succeeds
- **Committed in:** e4dab65 (Task 2 commit)

**2. [Rule 1 - Bug] Fixed AI SDK v6 tool part type mismatch**
- **Found during:** Task 2 (build verification)
- **Issue:** Used `part.type === 'tool-invocation'` and `part.toolInvocation` (v5 API); v6 uses `type: 'tool-${toolName}'` with properties directly on part
- **Fix:** Changed to `part.type.startsWith('tool-')` with generic cast for property access
- **Files modified:** message-bubble.tsx
- **Verification:** TypeScript build passes
- **Committed in:** e4dab65 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking dependency, 1 API version bug)
**Impact on plan:** Both fixes necessary for build to succeed. No scope creep.

## Issues Encountered
None beyond the auto-fixed deviations above.

## User Setup Required

**External services require manual configuration:**
- `ANTHROPIC_API_KEY` environment variable needed for chat agent to function
- Source: Anthropic Console (console.anthropic.com) -> API Keys -> Create Key
- Add to `.env.local` in the `finally/` directory

## Next Phase Readiness
- Chat agent ready for end-to-end testing once ANTHROPIC_API_KEY is configured
- Chat infrastructure ready for Phase 3 bank connection integration (agent can be extended with Plaid tools)
- Source card rendering ready for any future tool that returns CFPB article metadata

## Self-Check: PASSED

All 13 created files verified on disk. All 3 task commits verified in git log.

---
*Phase: 02-financial-checkup*
*Completed: 2026-03-15*
