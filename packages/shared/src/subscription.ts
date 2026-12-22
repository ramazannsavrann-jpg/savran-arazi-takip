import { formatTrDate } from './field';
import { formats } from './locale';

/**
 * Abonelik (Faz 15, KARARLAR 47). Tarihler İstanbul takvim günü, 'YYYY-AA-GG' metni olarak taşınır
 * (saat dilimi kayması olmasın diye Date'e çevrilmeden hesaplanır). Yazma yetkisinin asıl denetimi
 * veritabanındadır (RLS); buradaki hesap yalnız ekrandaki uyarı ve formun varsayılanları içindir.
 */

export const SUBSCRIPTION_KINDS = ['monthly', 'halfyear', 'yearly', 'free'] as const;
export type SubscriptionKind = (typeof SUBSCRIPTION_KINDS)[number];

/** Aylık bayi aboneliği, Türkiye (KARARLAR 82). Uygulamada fiyatı mağaza gösterir; bu yalnız yönetici panelinin varsayılanı. */
export const MONTHLY_PRICE_TRY = 1200;

/** "Süresiz" ücretsiz (Ramazan, 2026-12-15; KARARLAR 79): 10 yıllık ücretsiz dönem; ekranda tarih yerine "süresiz" yazılır. */
export const UNLIMITED_FREE_DAYS = 3650;
export function isUnlimitedFree(kind: SubscriptionKind | null, startToEndOrLeftDays: number): boolean {
  return kind === 'free' && startToEndOrLeftDays > 5 * 365;
}

/** Denemenin bitmesine bu kadar gün kala "abone ol" şeridi çıkar (Türkiye: 9 Şubat − 14 = 26 Ocak 2027; KARARLAR 90, 101). */
export const TRIAL_NOTICE_DAYS = 14;

/** Bitişe bu kadar gün (veya daha az) kalınca bayiye uyarı gösterilir. */
export const SUBSCRIPTION_WARN_DAYS = 7;

export type SubscriptionStatus = {
  /** Abonelik kontrolü açık mı (kapalıyken kimse salt okunur olmaz). */
  enforced: boolean;
  /** Sunucunun İstanbul'a göre bugünü. */
  today: string;
  /** Bugünü kapsayan dönem var mı. */
  active: boolean;
  kind: SubscriptionKind | null;
  endsOn: string | null;
  lastEndsOn: string | null;
  nextStartsOn: string | null;
  /** Şu an yalnız 1 haftalık deneme sayesinde yazabiliyor (KARARLAR 101). */
  trial?: boolean;
  /** Ücretsiz sürenin son günü (abonelik ertesi gün gerekir); bilinmiyorsa null. */
  trialEndsOn?: string | null;
  /** Süren mağaza aboneliği (yönetici tanımlamasında yok). */
  store?: { store: 'apple' | 'google'; autoRenew: boolean } | null;
};

export type SubscriptionView =
  | { state: 'not_enforced' }
  | { state: 'trial'; endsOn: string; daysLeft: number }
  | { state: 'active'; kind: SubscriptionKind; endsOn: string; daysLeft: number; endingSoon: boolean }
  | { state: 'expired'; lastEndsOn: string | null; nextStartsOn: string | null };

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

function parse(ymd: string): [number, number, number] {
  const m = YMD.exec(ymd);
  if (!m) throw new Error(`geçersiz tarih: ${ymd}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function toYmd(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function utcDays(ymd: string): number {
  const [y, m, d] = parse(ymd);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

export function isYmd(value: string): boolean {
  if (!YMD.test(value)) return false;
  const [y, m, d] = parse(value);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function addDaysYmd(ymd: string, days: number): string {
  const dt = new Date((utcDays(ymd) + days) * 86_400_000);
  return toYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/** İki gün arasındaki fark (b − a), gün olarak. */
export function daysBetween(a: string, b: string): number {
  return Math.round(utcDays(b) - utcDays(a));
}

/** Ay ekler; ayın son günü taşarsa o ayın son gününe çeker (31 Ocak + 1 ay = 28/29 Şubat). */
export function addMonths(ymd: string, months: number): string {
  const [y, m, d] = parse(ymd);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return toYmd(ny, nm, Math.min(d, last));
}

/**
 * Dönemin son günü (dahil). Aylık: başlangıç + 1 ay − 1 gün (8 Aralık → 7 Ocak);
 * yıllık: + 1 yıl − 1 gün; ücretsiz: verilen gün sayısı kadar (varsayılan 30).
 */
export function subscriptionEndDate(kind: SubscriptionKind, startsOn: string, freeDays = 30): string {
  if (kind === 'monthly') return addDaysYmd(addMonths(startsOn, 1), -1);
  if (kind === 'halfyear') return addDaysYmd(addMonths(startsOn, 6), -1);
  if (kind === 'yearly') return addDaysYmd(addMonths(startsOn, 12), -1);
  return addDaysYmd(startsOn, Math.max(1, Math.round(freeDays)) - 1);
}

/** Yeni dönemin varsayılan başlangıcı: süren dönem varsa bitişinin ertesi günü, yoksa bugün. */
export function nextSubscriptionStart(currentEndsOn: string | null, today: string): string {
  if (currentEndsOn && daysBetween(today, currentEndsOn) >= 0) return addDaysYmd(currentEndsOn, 1);
  return today;
}

/** Ekranda ne gösterileceği. */
export function subscriptionView(s: SubscriptionStatus): SubscriptionView {
  if (s.trial && s.endsOn) {
    return { state: 'trial', endsOn: s.endsOn, daysLeft: daysBetween(s.today, s.endsOn) };
  }
  if (s.active && s.endsOn && s.kind) {
    const daysLeft = daysBetween(s.today, s.endsOn);
    // Kontrol kapalıyken dönem bilgisi gösterilir ama "bitiyor" uyarısı çıkmaz (bitince bir şey değişmez).
    return {
      state: 'active',
      kind: s.kind,
      endsOn: s.endsOn,
      daysLeft,
      endingSoon: s.enforced && daysLeft < SUBSCRIPTION_WARN_DAYS,
    };
  }
  if (!s.enforced) return { state: 'not_enforced' };
  return { state: 'expired', lastEndsOn: s.lastEndsOn, nextStartsOn: s.nextStartsOn };
}

/**
 * "…tarihinden itibaren abonelik gerekecek" şeridi: ücretsiz sürenin bitmesine 14 gün veya az kaldıysa aboneliğin
 * gerekeceği ilk gün. Ücretsiz süreyi aşan dönemi olan bayiye gösterilmez.
 */
export function subscriptionNeededFrom(s: SubscriptionStatus): string | null {
  if (!s.trialEndsOn || !s.today) return null;
  const left = daysBetween(s.today, s.trialEndsOn);
  if (left < 0 || left > TRIAL_NOTICE_DAYS) return null;
  if (!s.trial && s.active && s.endsOn && daysBetween(s.trialEndsOn, s.endsOn) > 0) return null;
  return addDaysYmd(s.trialEndsOn, 1);
}

/** Bayi şu an salt okunur mu (abonelik yüzünden). Askı ayrıca denetlenir. */
export function isSubscriptionReadOnly(s: SubscriptionStatus | null | undefined): boolean {
  return !!s && s.enforced && !s.active;
}

/** '2026-12-08' → '08.12.2026' */
export function formatDateTr(ymd: string): string {
  if (formats().date !== 'dots') return formatTrDate(ymd);
  const [y, m, d] = parse(ymd);
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

/** '08.12.2026', '8.12.2026', '08/12/2026' → '2026-12-08'; geçersizse null. */
export function parseDateTr(input: string): string | null {
  const m = /^\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})\s*$/.exec(input);
  if (!m) return null;
  const ymd = toYmd(Number(m[3]), Number(m[2]), Number(m[1]));
  return isYmd(ymd) ? ymd : null;
}

/** 2000 → '2.000 TL'; 1250.5 → '1.250,50 TL' */
export function formatTry(amount: number): string {
  const fixed = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  const [int, dec] = fixed.split('.');
  const grouped = int!.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grouped}${dec ? `,${dec}` : ''} TL`;
}
