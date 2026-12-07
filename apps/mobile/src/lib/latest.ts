import { useCallback, useRef } from 'react';

/**
 * Yalnız EN SON başlatılan isteğin sonucunu uygular. Hızlı arama/filtre değişiminde geç gelen eski
 * cevabın yeni listenin üzerine yazmasını önler.
 *   const latest = useLatest();
 *   latest(listX(...)).then(apply)  // eskiyse then hiç çağrılmaz
 */
export function useLatest() {
  const seq = useRef(0);
  return useCallback(<T>(promise: Promise<T>): Promise<T> => {
    const mine = ++seq.current;
    return new Promise<T>((resolve, reject) => {
      promise.then(
        (v) => mine === seq.current && resolve(v),
        (e) => mine === seq.current && reject(e),
      );
    });
  }, []);
}
