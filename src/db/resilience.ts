/**
 * Timeouts and retries for the database, which is reached over the network.
 *
 * - Every HTTP request to the database gives up after `DB_TIMEOUT_MS`.
 * - A request is retried automatically only when it provably never reached the
 *   database (connection refused, host not found, or HTTP 429 "slow down").
 *   That is safe even for writes: nothing can be saved twice.
 * - Reads can additionally be wrapped in `withRetry`, which also retries
 *   timeouts and temporary server errors, because repeating a read is harmless.
 */

export const DB_TIMEOUT_MS = 10_000;
const MAX_RETRIES = 2;

const NOT_SENT_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "UND_ERR_CONNECT_TIMEOUT",
]);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 150 ms, then 450 ms, with ±25% jitter so many servers don't retry in step. */
export function backoff(attempt: number) {
  const base = 150 * 3 ** attempt;
  return Math.round(base * (0.75 + Math.random() * 0.5));
}

function errorCodes(error: unknown): string[] {
  const codes: string[] = [];
  let current: unknown = error;
  for (let depth = 0; current && depth < 5; depth++) {
    const e = current as { code?: unknown; cause?: unknown };
    if (typeof e.code === "string") codes.push(e.code);
    current = e.cause;
  }
  return codes;
}

/** True when the request never left this server, so repeating it is safe. */
export function wasNotSent(error: unknown) {
  return errorCodes(error).some((code) => NOT_SENT_CODES.has(code));
}

/** `fetch` for the database client: a timeout on every request and safe retries. */
export function createDatabaseFetch(baseFetch: typeof fetch = fetch) {
  return async function databaseFetch(request: Request): Promise<Response> {
    for (let attempt = 0; ; attempt++) {
      // A request body can only be read once, so each attempt sends a copy.
      const copy = request.clone();
      try {
        const response = await baseFetch(copy, {
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(DB_TIMEOUT_MS)]),
        });
        if (response.status === 429 && attempt < MAX_RETRIES) {
          await response.body?.cancel();
          const retryAfter = Number(response.headers.get("retry-after"));
          await sleep(retryAfter > 0 ? Math.min(retryAfter * 1000, 2000) : backoff(attempt));
          continue;
        }
        return response;
      } catch (error) {
        if (attempt < MAX_RETRIES && wasNotSent(error) && !request.signal.aborted) {
          await sleep(backoff(attempt));
          continue;
        }
        throw error;
      }
    }
  };
}

const TRANSIENT =
  /timeout|timed out|aborted|fetch failed|network|socket|ECONN|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|HRANA_WEBSOCKET|SERVER_ERROR|\b(429|500|502|503|504)\b/i;

/** Errors worth trying again; constraint and syntax errors are not. */
export function isTransient(error: unknown) {
  if (wasNotSent(error)) return true;
  const codes = errorCodes(error).join(" ");
  if (/SQLITE_(CONSTRAINT|ERROR|MISMATCH|RANGE)/.test(codes)) return false;
  const text = `${codes} ${error instanceof Error ? `${error.name} ${error.message}` : String(error)}`;
  return TRANSIENT.test(text);
}

/** Runs a read again (twice at most) when it fails for a temporary reason. */
export async function withRetry<T>(read: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await read();
    } catch (error) {
      if (attempt >= MAX_RETRIES || !isTransient(error)) throw error;
      await sleep(backoff(attempt));
    }
  }
}

/**
 * Turso is reached over HTTPS rather than a WebSocket: on serverless hosting
 * each request is independent, so there is no connection to set up or keep
 * open per instance, which is what a connection pool would otherwise do.
 */
export function toHttpUrl(url: string) {
  return url.startsWith("libsql://") ? `https://${url.slice("libsql://".length)}` : url;
}
