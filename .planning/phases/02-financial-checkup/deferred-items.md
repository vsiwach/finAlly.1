# Deferred Items - Phase 02

## Pre-existing Build Errors (Out of Scope)

1. **message-bubble.tsx:46** - `Property 'toolInvocation' does not exist on type` in `src/features/chat/components/message-bubble.tsx`. This is an AI SDK v6 type mismatch in the chat feature (not part of checkup plan).

2. **complaints.test.ts:188-190** - Possibly undefined aggregation properties. Pre-existing test type errors in data pipeline tests.
