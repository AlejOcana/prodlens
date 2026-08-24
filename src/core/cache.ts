/** In-memory TTL cache with hit-rate tracking. */
export interface CacheStats {
  size: number;
  hits: number;
  misses: number;
  hitRate: number;
}

export class TtlCache {
  private store = new Map<string, { value: unknown; expiresAt: number }>();
  private hits = 0;
  private misses = 0;

  constructor(private ttlMs = 10 * 60 * 1000) {}

  /** Deterministic short hash — stable across sessions for the same input. */
  static hash(input: string): string {
    let h = 2166136261;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  generateKey(promptKey: string, promptVersion: number, payload: string): string {
    return `${promptKey}:v${promptVersion}:${TtlCache.hash(payload)}`;
  }

  has(key: string): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  get<T = unknown>(key: string): T | undefined {
    if (!this.has(key)) {
      this.misses++;
      return undefined;
    }
    this.hits++;
    return this.store.get(key)!.value as T;
  }

  set(key: string, value: unknown): void {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  clear(): void {
    this.store.clear();
    this.hits = 0;
    this.misses = 0;
  }

  stats(): CacheStats {
    const total = this.hits + this.misses;
    return {
      size: this.store.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: total === 0 ? 0 : this.hits / total,
    };
  }
}

/** Shared app cache instance. */
export const appCache = new TtlCache();
