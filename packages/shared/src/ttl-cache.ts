/**
 * Bellekte süreli önbellek: değer `ttlMs` boyunca yeniden istenmez. Aynı anda gelen istekler tek isteğe katılır.
 * Yalnız bellek: telefona yazılmaz, uygulama kapanınca silinir. `clear` bilgi değişince (ör. plan kaydı) çağrılır.
 */
export type TtlCache<T> = {
  get: (key: string) => Promise<T>;
  clear: () => void;
};

export function createTtlCache<T>(
  fetcher: (key: string) => Promise<T>,
  ttlMs: number,
  now: () => number = () => Date.now(),
): TtlCache<T> {
  const values = new Map<string, { at: number; value: T }>();
  const running = new Map<string, Promise<T>>();
  let generation = 0;
  return {
    get(key) {
      const hit = values.get(key);
      if (hit && now() - hit.at < ttlMs) return Promise.resolve(hit.value);
      const current = running.get(key);
      if (current) return current;
      const gen = generation;
      const mine = fetcher(key).then(
        (value) => {
          if (running.get(key) === mine) running.delete(key);
          // clear() istek sürerken çağrıldıysa eski cevap belleğe yazılmaz.
          if (gen === generation) values.set(key, { at: now(), value });
          return value;
        },
        (error: unknown) => {
          if (running.get(key) === mine) running.delete(key);
          throw error;
        },
      );
      running.set(key, mine);
      return mine;
    },
    clear() {
      generation += 1;
      values.clear();
      running.clear();
    },
  };
}
