// Paket ortamdan bağımsız (DOM/Node türleri yok); zamanlayıcılar her çalışma ortamında genel nesnede bulunur.
declare function setTimeout(callback: () => void, ms: number): unknown;
declare function clearTimeout(handle: unknown): void;

/** İlk çağrıdan sonra `ms` içinde gelen çağrıları toplayıp bir kez çalıştırır. cancel bekleyeni iptal eder. */
export function batched(fn: () => void, ms: number): { call: () => void; cancel: () => void } {
  let timer: unknown = null;
  return {
    call: () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        fn();
      }, ms);
    },
    cancel: () => {
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
