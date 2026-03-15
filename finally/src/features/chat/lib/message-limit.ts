/**
 * Message limit tracking for anonymous (non-signed-up) users.
 *
 * Uses an in-memory store keyed by session ID. In production,
 * the session ID comes from a cookie set by the API route.
 * Authenticated users bypass the limit entirely.
 */

export const FREE_MESSAGE_LIMIT = 5;

// In-memory store for message counts (per session).
// In production this is effectively per-serverless-invocation,
// but combined with cookie-based tracking in the API route,
// provides adequate gating for anonymous users.
const messageCounts = new Map<string, number>();

/**
 * Get the current message count for a session.
 * Returns 0 for unknown sessions.
 */
export function getMessageCount(sessionId: string): number {
  return messageCounts.get(sessionId) ?? 0;
}

/**
 * Increment the message count for a session and return the new count.
 */
export function incrementMessageCount(sessionId: string): number {
  const current = getMessageCount(sessionId);
  const next = current + 1;
  messageCounts.set(sessionId, next);
  return next;
}
