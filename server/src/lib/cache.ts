/*
 * Small in-process cache. The application runs as a single process (see deploy/ecosystem.config.cjs),
 * so no external cache server is required. Every admin write clears it.
 */
const store = new Map<string, { value: unknown; expires: number }>();

export async function cached<T>(key: string, load: () => Promise<T>, ttlMs = 60_000): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  const value = await load();
  store.set(key, { value, expires: Date.now() + ttlMs });
  return value;
}

export const clearCache = () => store.clear();
