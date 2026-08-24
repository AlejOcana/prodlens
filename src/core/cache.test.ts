import { describe, expect, it } from "vitest";
import { TtlCache } from "./cache";

describe("TtlCache", () => {
  it("stores and retrieves values", () => {
    const cache = new TtlCache();
    cache.set("k", { a: 1 });
    expect(cache.has("k")).toBe(true);
    expect(cache.get<{ a: number }>("k")?.a).toBe(1);
  });

  it("expires entries after TTL", () => {
    const cache = new TtlCache(5);
    cache.set("k", "v");
    // simulate expiry by backdating
    (cache as unknown as { store: Map<string, { expiresAt: number }> }).store.get("k")!.expiresAt =
      Date.now() - 1;
    expect(cache.has("k")).toBe(false);
    expect(cache.get("k")).toBeUndefined();
  });

  it("tracks hit rate", () => {
    const cache = new TtlCache();
    cache.set("a", 1);
    cache.get("a"); // hit
    cache.get("missing"); // miss
    const stats = cache.stats();
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
    expect(stats.hitRate).toBe(0.5);
  });

  it("generates deterministic keys that change with prompt version", () => {
    const k1 = TtlCache.hash("same input");
    const k2 = TtlCache.hash("same input");
    const k3 = TtlCache.hash("different input");
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);

    const cache = new TtlCache();
    const keyV1 = cache.generateKey("itemAnalysis", 1, "text");
    const keyV2 = cache.generateKey("itemAnalysis", 2, "text");
    expect(keyV1).not.toBe(keyV2);
  });

  it("clear resets stats and entries", () => {
    const cache = new TtlCache();
    cache.set("a", 1);
    cache.get("a");
    cache.clear();
    expect(cache.stats().size).toBe(0);
    expect(cache.stats().hits).toBe(0);
  });
});
