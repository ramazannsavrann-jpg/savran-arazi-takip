import { router } from 'expo-router';

const HOME = { dealer: '/dealer/plans', farmer: '/farmer/plans' } as const;
/** "Diğer" panelinden açılan sekmeler: geri basınca panel yeniden açılır. */
const FROM_MORE = ['/dealer/map', '/dealer/more'];

const reopeners = new Set<() => void>();
/** Bayi alt menüsü dinler: "Diğer" panelini yeniden aç. */
export function onReopenMore(fn: () => void) {
  reopeners.add(fn);
  return () => {
    reopeners.delete(fn);
  };
}

/** Alt menüde, rolün ana ekranı dışındaki ekranlar ("‹ Geri" olanlar). */
export const isTabWithBack = (path: string) =>
  /^\/(dealer|farmer)\/[^/]+$/.test(path) && path !== HOME.dealer && path !== HOME.farmer;

/**
 * Alt menü ekranlarındaki "‹ Geri": bir önceki ekrana; önceki ekran yoksa ana ekrana. "Diğer"den açılan
 * Harita ve Hesabım'da "Diğer" paneline döner (Ramazan, 2026-12-22).
 */
export function tabBack(path: string) {
  if (router.canGoBack()) router.back();
  else router.replace(path.startsWith('/farmer') ? HOME.farmer : HOME.dealer);
  if (FROM_MORE.includes(path)) reopeners.forEach((fn) => fn());
}
