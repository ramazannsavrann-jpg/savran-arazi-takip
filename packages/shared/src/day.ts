/**
 * "Bugün"ün hangi saat dilimine göre sayıldığı (KARARLAR 106). Türkiye'de her zaman İstanbul (sabit UTC+3): eski
 * telefonların saat dilimi bilgisi yanlış olabiliyor. Yurt dışında telefonun saat dilimi. Sunucuya da aynı dilim
 * gönderilir (x-time-zone), böylece ekrandaki liste ile sayılar aynı güne bakar.
 * Abonelik günleri bundan etkilenmez; onlar sunucuda hep İstanbul gününe göredir.
 */
const ISTANBUL_OFFSET_MS = 3 * 3600 * 1000;

/** null: İstanbul. */
let zone: string | null = null;
export const dayZone = (): string | null => zone;
export function setDayZone(z: string | null): void {
  zone = z;
}

export function pickDayZone(region: string | null, timeZone: string | null | undefined): string | null {
  if (!timeZone || region === 'TR') return null;
  return /^(Europe\/Istanbul|Asia\/Istanbul|Turkey)$/.test(timeZone) ? null : timeZone;
}

/** Cihazın saat dilimi adı (ör. "America/Sao_Paulo"); okunamazsa null. */
export function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

/** Zaman damgasının yerel saati, UTC alanlarında (toISOString ile okunur). */
export function localTime(ms: number): Date {
  const offset = zone === null ? ISTANBUL_OFFSET_MS : -new Date(ms).getTimezoneOffset() * 60_000;
  return new Date(ms + offset);
}

/** Bugünün tarihi "YYYY-MM-DD". */
export function todayYmd(now: Date = new Date()): string {
  return localTime(now.getTime()).toISOString().slice(0, 10);
}

/** Bir zaman damgasının günü "YYYY-MM-DD". */
export function dayOfTimestamp(ts: string): string {
  return todayYmd(new Date(ts));
}
