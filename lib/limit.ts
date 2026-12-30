// একটা সার্ভারের জন্য যথেষ্ট; একাধিক সার্ভারে চালালে Postgres বা Redis-এ নিতে হবে।
export function createLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  const recent = (key: string) => (hits.get(key) ?? []).filter((t) => now() - t < windowMs);
  return {
    full: (key: string) => recent(key).length >= limit,
    hit(key: string) {
      for (const [other, times] of hits) {
        if (times.every((t) => now() - t >= windowMs)) hits.delete(other);
      }
      hits.set(key, [...recent(key), now()]);
    },
    clear: (key: string) => void hits.delete(key),
  };
}
