interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();

export const AppCache = {
  get<T>(key: string): T | null {
    const entry = store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      store.delete(key);
      return null;
    }
    return entry.data as T;
  },

  set<T>(key: string, data: T, ttlMs: number): void {
    store.set(key, { data, expiresAt: Date.now() + ttlMs });
  },

  invalidate(key: string): void {
    store.delete(key);
  },

  invalidatePattern(pattern: string): void {
    for (const key of store.keys()) {
      if (key.includes(pattern)) {
        store.delete(key);
      }
    }
  },

  clear(): void {
    store.clear();
  },

  size(): number {
    return store.size;
  },
};
