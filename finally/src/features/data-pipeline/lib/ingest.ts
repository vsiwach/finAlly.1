/**
 * Shared data pipeline utilities: batch insert, progress logging, retry with backoff.
 */

/**
 * Retry a function with exponential backoff.
 * Useful for wrapping external API calls that may be rate-limited or flaky.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt === maxRetries) {
        break;
      }

      const delay = baseDelayMs * Math.pow(2, attempt);
      console.warn(
        `[ingest] Attempt ${attempt + 1}/${maxRetries + 1} failed: ${lastError.message}. Retrying in ${delay}ms...`
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

/**
 * Process items in batches, calling the handler for each batch.
 * Returns the total number of items processed.
 */
export async function batchProcess<T>(
  items: T[],
  batchSize: number,
  handler: (batch: T[]) => Promise<void>,
  label?: string
): Promise<number> {
  let processed = 0;

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    await handler(batch);
    processed += batch.length;

    if (label) {
      console.log(`[ingest:${label}] Processed ${processed}/${items.length}`);
    }
  }

  return processed;
}

/**
 * Log progress for a data ingestion operation.
 */
export function logProgress(source: string, message: string): void {
  console.log(`[ingest:${source}] ${message}`);
}
