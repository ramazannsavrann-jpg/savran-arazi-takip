import { localTime } from './day';
import { parseLooseNumber } from './format';
import { formats } from './locale';

/**
 * Arazide birden çok ürün (ISTEKLER 28, 36): sayı sınırı yok. Ürün başına ayrı dekar yok; tek "Ekili ürün" alanında
 * virgülle saklanır ("Patlıcan, Hıyar"), böylece listeler, plan kopyası ve WhatsApp metni değişmeden çalışır.
 */
export const MAX_CROP_TEXT = 80; // veritabanındaki alanın sınırı (fields / seasons / plan kopyası)

/** "Patlıcan, hıyar ,  " → ["Patlıcan", "hıyar"]; aynı ürün (büyük/küçük harf farkıyla) bir kez. */
export function splitCrops(text: string | null | undefined): string[] {
  const out: string[] = [];
  for (const raw of (text ?? '').split(',')) {
    const c = raw.trim().replace(/\s+/g, ' ');
    if (c && !out.some((o) => o.toLocaleLowerCase('tr-TR') === c.toLocaleLowerCase('tr-TR'))) out.push(c);
  }
  return out;
}

/** Listeyi kaydedilecek metne çevirir. */
export function joinCrops(crops: string[]): string {
  return splitCrops(crops.join(',')).join(', ');
}

/**
 * Ekrandaki birimde yazılan alanı okur, dekar olarak döner (KARARLAR 107): "5", "5,5", "1.250,5" (Türkçe) ve yaşlı kullanıcının sık yazdığı "5.5" (nokta ondalık).
 * 0 veya geçersiz → null. En fazla 99.999.999,99.
 */
export function parseDecare(input: string): number | null {
  const s = input.trim().replace(/\s/g, '');
  if (!s) return null;
  const n = parseLooseNumber(s);
  if (n === null || !Number.isFinite(n)) return null;
  const decares = Math.round(n * formats().decaresPerUnit * 100) / 100;
  return decares > 0 && decares < 1e8 ? decares : null;
}

/** "7.12.2026", "07/12/2026", "7-12-2026" → "2026-12-07"; geçersiz/gerçek dışı tarih → null. */
export function parseTrDate(input: string): string | null {
  const m = input.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  if (y < 2000 || y > 2100) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "2026-12-07" → "7.12.2026" */
export function formatTrDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  const f = formats();
  if (f.date === 'words') return `${Number(m[3])} ${f.months[Number(m[2]) - 1]} ${m[1]}`;
  if (f.date === 'slash') return `${m[3]}/${m[2]}/${m[1]}`;
  return `${Number(m[3])}.${Number(m[2])}.${m[1]}`;
}

/** GPS doğruluğu: 7.6 → "± 8 m"; 1 km üstü "± 1,2 km". */
export function formatAccuracy(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return '';
  if (meters >= 1000)
    return `± ${(Math.round(meters / 100) / 10).toString().replace('.', formats().decimal)} km`;
  return `± ${Math.max(1, Math.round(meters))} m`;
}

/** Konumu "36,88412, 30,71250" yerine harita adresleri için nokta ondalıkla, 6 hane. */
function coord(n: number): string {
  return n.toFixed(6);
}

/** Yol tarifi adresleri (telefonun harita uygulaması). */
export function directionsUrls(lat: number, lng: number) {
  const dest = `${coord(lat)},${coord(lng)}`;
  return {
    /** Android ve web: Google Haritalar (uygulama yüklüyse onda açılır). */
    google: `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`,
    /** iPhone: Google Haritalar uygulaması. */
    googleIos: `comgooglemaps://?daddr=${dest}&directionsmode=driving`,
    /** iPhone: Apple Haritalar. */
    apple: `maps://?daddr=${dest}&dirflg=d`,
  };
}

/** Geçerli konum mu (0,0 ve aralık dışı reddedilir). */
export function isValidLocation(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/**
 * Zaman damgasını (UTC) yerel takvim gününe çevirir (KARARLAR 106): "2026-12-07T22:30:00Z" → "8.12.2026".
 * Tarih sütunları (date) için formatTrDate kullanın.
 */
export function formatTrDateOfTimestamp(ts: string | null | undefined): string {
  if (!ts) return '';
  const ms = Date.parse(ts);
  if (!Number.isFinite(ms)) return '';
  return formatTrDate(localTime(ms).toISOString());
}

export type CropKind = 'tomato' | 'pepper' | 'cucumber' | 'eggplant' | 'zucchini' | 'bean' | 'other';
/** Ürün adı serbest yazıdır; 7 dildeki yaygın adların kökü aranır. Tanınmayan ürün 'other' (yaprak resmi). */
const CROP_ROOTS: [Exclude<CropKind, 'other'>, string[]][] = [
  ['tomato', ['domates', 'tomat', 'pomodor']],
  ['eggplant', ['patlican', 'eggplant', 'aubergin', 'berenjen', 'berinjel', 'melanzan']],
  ['cucumber', ['hiyar', 'salatalik', 'cucumber', 'pepino', 'gurke', 'concombre', 'cetriol']],
  ['zucchini', ['kabak', 'zucchin', 'courgette', 'squash', 'calabac', 'abobrinha']],
  ['bean', ['fasulye', 'bean', 'judia', 'bohne', 'haricot', 'feijao', 'fagiol']],
  ['pepper', ['biber', 'pepper', 'pimient', 'paprika', 'poivron', 'pimentao', 'peperon']],
];
export function cropKind(crop: string | null | undefined): CropKind {
  const t = (crop ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return CROP_ROOTS.find(([, roots]) => roots.some((r) => t.includes(r)))?.[0] ?? 'other';
}
