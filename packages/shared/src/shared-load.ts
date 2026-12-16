/**
 * Aynı bilgiyi aynı anda birkaç ekran istediğinde tek istek gider; son gelen değer bellekte durur, yeni açılan
 * ekran onunla hemen başlar ve arkada tazeler. Yalnız bellek: telefona yazılmaz, uygulama kapanınca silinir.
 */
export type SharedLoad<T> = {
  /** Son başarılı değer (yoksa undefined). İstek göndermez. */
  peek: (key: string) => T | undefined;
  /**
   * Yükler. Süren istek varsa ona katılır. fresh: süren isteğe katılmaz, yenisini gönderir
   * (bilgi az önce değiştiyse eski cevap alınmasın).
   */
  load: (key: string, opts?: { fresh?: boolean }) => Promise<T>;
};

export function createSharedLoad<T>(fetcher: (key: string) => Promise<T>): SharedLoad<T> {
  const values = new Map<string, T>();
  const running = new Map<string, Promise<T>>();
  return {
    peek: (key) => values.get(key),
    load(key, opts) {
      const current = running.get(key);
      if (current && !opts?.fresh) return current;
      const mine: Promise<T> = fetcher(key).then(
        (value) => {
          // Daha yeni bir istek başladıysa bu geç kalan cevap belleğe yazılmaz.
          if (running.get(key) === mine) {
            running.delete(key);
            values.set(key, value);
          }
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
  };
}
