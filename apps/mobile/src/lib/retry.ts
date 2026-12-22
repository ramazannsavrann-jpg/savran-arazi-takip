import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { checkOnline } from './online';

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

/** Bağlantı gelince başlatılan yüklemeye tanınan süre; yavaş internette cevabı beklerken yenisi başlatılıp iptal edilmesin. */
const SLOW_LOAD_MS = 20000;

/**
 * Yükleme başarısızken ekran açıksa 5 saniyede bir bağlantı yoklanır; bağlantı varsa yükleme BİR kez başlatılır ve cevabı
 * beklenir. (Her 5 saniyede yeniden yüklemek, cevabı 5 saniyeden uzun süren bağlantıda ekranı hiç açmıyordu; 2026-12-22.)
 */
export function useRetryWhile(failed: boolean, load: () => unknown) {
  const focused = useIsFocused();
  useEffect(() => {
    if (!failed || !focused) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const wait = (ms: number) => {
      timer = setTimeout(async () => {
        const online = await checkOnline();
        if (!alive) return;
        if (online) load();
        wait(online ? SLOW_LOAD_MS : RETRY_MS);
      }, ms);
    };
    wait(RETRY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [failed, focused, load]);
}
