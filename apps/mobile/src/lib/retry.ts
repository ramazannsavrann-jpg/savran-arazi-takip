import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';

/** İnternet yokken kendiliğinden yeniden deneme aralığı. */
export const RETRY_MS = 5000;

const listeners = new Set<() => void>();
export function onRetryConnection(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
/** "Tekrar dene": bekleyen bütün ekranlar hemen yeniden dener. */
export const retryConnection = () => listeners.forEach((fn) => fn());

/** Yükleme başarısızken ekran açıksa her 5 saniyede bir yeniden dener; internet gelince liste kendiliğinden dolar. */
export function useRetryWhile(failed: boolean, load: () => unknown) {
  const focused = useIsFocused();
  useEffect(() => {
    if (!failed || !focused) return;
    const t = setInterval(load, RETRY_MS);
    return () => clearInterval(t);
  }, [failed, focused, load]);
}
