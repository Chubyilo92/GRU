/**
 * ARCHITECTURE-RULES 3: analytics, crash reporting and GIF search can fail or be removed and
 * gameplay still works. Wrap every vendor call in these helpers.
 */
export function failOpenSync<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export async function failOpenAsync<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}
