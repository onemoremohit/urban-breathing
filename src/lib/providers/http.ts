/** Strips API keys and tokens from error messages to prevent credential leakage. */
export function redactSecrets(input: string): string {
  return input
    .replace(/(api-key|apikey|token|key)=([^&\s]+)/gi, "$1=[REDACTED]")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]");
}

/**
 * Fetches JSON from a URL with configurable timeout, automatic retries,
 * and credential redaction on error messages.
 *
 * @param url - Target URL.
 * @param options - Fetch options extended with `timeoutMs` and `retries`.
 * @returns Parsed JSON response of type T.
 * @throws Error with redacted message if all attempts fail.
 */
export async function fetchJsonWithTimeout<T>(
  url: string,
  options: RequestInit & { timeoutMs?: number; retries?: number } = {}
): Promise<T> {
  const { timeoutMs = 8000, retries = 1, ...fetchOpts } = options;

  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...fetchOpts,
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      clearTimeout(timer);
      const rawMsg = err instanceof Error ? err.message : String(err);
      lastError = new Error(redactSecrets(rawMsg));
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }

  throw lastError ?? new Error("Network request failed");
}

/**
 * Computes the great-circle distance between two geographic coordinates
 * using the Haversine formula.
 *
 * @returns Distance in kilometres, rounded to one decimal place.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
/** Earth's mean radius in kilometres, used by {@link haversineDistanceKm}. */
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

/**
 * Logs a structured server event with automatic secret redaction.
 * Uses `console.error`, `console.warn`, or `console.info` based on level
 * (the only intentional console usage in the codebase — server-side structured logs).
 */
export function logServerEvent(level: "info" | "warn" | "error", event: string, meta?: Record<string, unknown>) {
  const safeMeta = meta
    ? Object.fromEntries(
        Object.entries(meta).map(([k, v]) => [k, typeof v === "string" ? redactSecrets(v) : v])
      )
    : undefined;
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...(safeMeta ? { meta: safeMeta } : {}),
  };
  if (level === "error") {
    console.error(JSON.stringify(entry));
  } else if (level === "warn") {
    console.warn(JSON.stringify(entry));
  } else {
    console.info(JSON.stringify(entry));
  }
}
