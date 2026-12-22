import { visitAge, type VisitAge } from './visit';

/**
 * Harita (Faz 12): ziyaret rengi, rota sıralaması ve çok duraklı yol tarifi bağlantısı.
 * Harita altyapısı MapLibre + OpenFreeMap (ücretsiz, anahtarsız; KARARLAR 40). Yol tarifi Google Haritalar bağlantısı.
 */
export type LatLng = { lat: number; lng: number };
/**
 * Harita renkleri (Ramazan, 2026-12-13): 4 durum. Gün sınırlarını ve renkleri bayi sahibi Ayarlar'dan değiştirir.
 *   recent: 0 – recentDays gün · warn: recentDays+1 – warnDays · long: warnDays+1 ve üstü · never: hiç gidilmedi
 */
export type VisitTone = 'recent' | 'warn' | 'long' | 'never';
export const VISIT_TONES: VisitTone[] = ['recent', 'warn', 'long', 'never'];

/** Seçilebilir renkler: birbirine karışmayan; yeşil ve turuncu yok (harita zemini yeşil). Veritabanıyla aynı liste. */
export const VISIT_PALETTE = ['#1769D2', '#F2B705', '#D62828', '#2B2B2B', '#7B3FC4', '#8A5A2B'] as const;

export type VisitSettings = {
  recentDays: number;
  warnDays: number;
  colors: Record<VisitTone, string>;
};

/** Varsayılan: 0–6 gün mavi, 7–14 sarı, 15+ kırmızı, hiç gidilmedi siyah. */
export const DEFAULT_VISIT_SETTINGS: VisitSettings = {
  recentDays: 6,
  warnDays: 14,
  colors: { recent: '#1769D2', warn: '#F2B705', long: '#D62828', never: '#2B2B2B' },
};

/** Gün sınırları geçerli mi? (1–365, ikinci sınır birinciden büyük, en çok 730.) */
export function validVisitDays(recentDays: number, warnDays: number): boolean {
  return (
    Number.isInteger(recentDays) &&
    Number.isInteger(warnDays) &&
    recentDays >= 1 &&
    recentDays <= 365 &&
    warnDays > recentDays &&
    warnDays <= 730
  );
}

/** Son ziyaretten bu yana gün; hiç gidilmediyse null. */
const visitDays = (age: VisitAge): number | null =>
  age.kind === 'never' ? null : age.kind === 'today' ? 0 : age.kind === 'yesterday' ? 1 : age.days;

export function visitTone(age: VisitAge, settings: VisitSettings = DEFAULT_VISIT_SETTINGS): VisitTone {
  const days = visitDays(age);
  if (days === null) return 'never';
  if (days <= settings.recentDays) return 'recent';
  if (days <= settings.warnDays) return 'warn';
  return 'long';
}

/** Lejant için gün aralığı: [başlangıç, bitiş]; bitiş null = "ve üstü"; hiç gidilmedi için null. */
export function visitToneRange(tone: VisitTone, settings: VisitSettings): [number, number | null] | null {
  switch (tone) {
    case 'recent':
      return [0, settings.recentDays];
    case 'warn':
      return [settings.recentDays + 1, settings.warnDays];
    case 'long':
      return [settings.warnDays + 1, null];
    default:
      return null;
  }
}

/** İki nokta arası kuş uçuşu mesafe (km). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Durakları en yakından başlayarak sıralar (en yakın komşu). Başlangıç verilmezse ilk duraktan başlar.
 * Az sayıda durak için yeterli; tam en kısa yol (gezgin satıcı) gerekmez.
 */
export function orderStops<T extends LatLng>(stops: T[], start?: LatLng | null): T[] {
  const left = [...stops];
  const out: T[] = [];
  let cur: LatLng | undefined = start ?? undefined;
  if (!cur && left.length) {
    out.push(left.shift()!);
    cur = out[0];
  }
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) {
      if (distanceKm(cur!, left[i]!) < distanceKm(cur!, left[best]!)) best = i;
    }
    cur = left.splice(best, 1)[0]!;
    out.push(cur as T);
  }
  return out;
}

/** Google Haritalar bağlantısı en fazla 9 ara durak + 1 varış kabul eder. */
export const MAX_ROUTE_STOPS = 10;

const fmt = (p: LatLng) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

/**
 * Çok duraklı yol tarifi (Google Haritalar, araçla). Başlangıç yazılmaz → telefonun o anki konumu.
 * Son durak varış, öncekiler ara durak. MAX_ROUTE_STOPS'tan fazlası kabul edilmez.
 */
export function routeUrl(stops: LatLng[]): string {
  if (stops.length === 0) throw new RangeError('Durak yok');
  if (stops.length > MAX_ROUTE_STOPS) throw new RangeError('Çok fazla durak');
  const dest = stops[stops.length - 1]!;
  const via = stops.slice(0, -1).map(fmt).join('|');
  const q = [`api=1`, `destination=${encodeURIComponent(fmt(dest))}`, `travelmode=driving`];
  if (via) q.push(`waypoints=${encodeURIComponent(via)}`);
  return `https://www.google.com/maps/dir/?${q.join('&')}`;
}

/** Haritanın ilk görünümü: noktaları kapsayan sınır; nokta yoksa Türkiye ortası. */
export function boundsOf(points: LatLng[]): [[number, number], [number, number]] | null {
  if (points.length === 0) return null;
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}
export const TURKEY_CENTER: LatLng = { lat: 39.0, lng: 35.2 };

/**
 * Ziyaret süzgeci (Ramazan, 2026-12-13: haritayla aynı dil). over = sınırı aşan (sarı + kırmızı + hiç gidilmeyen),
 * long = uzun süredir gidilmeyen (kırmızı), never = hiç gidilmeyen. Gün sınırları bayinin harita ayarından.
 */
export type VisitToneFilter = 'all' | 'over' | 'long' | 'never';
export const VISIT_TONE_FILTERS: VisitToneFilter[] = ['all', 'over', 'long', 'never'];

export function matchesVisitFilter(tone: VisitTone, filter: VisitToneFilter): boolean {
  switch (filter) {
    case 'over':
      return tone !== 'recent';
    case 'long':
      return tone === 'long';
    case 'never':
      return tone === 'never';
    default:
      return true;
  }
}

/** Açık zeminde okunur yazı rengi (sarı nokta yazıda koyu sarı olur). */
export function visitToneTextColor(tone: VisitTone, settings: VisitSettings): string {
  const c = settings.colors[tone];
  return c === '#F2B705' ? '#8A6100' : c;
}

/** Zemin rengine göre okunur yazı rengi (WCAG karşıtlığı): sarı gibi açık renkte koyu, diğerlerinde beyaz. */
export function textColorOn(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const dark = 0.0222; // #102A43
  return 1.05 / (l + 0.05) >= (l + 0.05) / (dark + 0.05) ? '#FFFFFF' : '#102A43';
}

/** Haritadaki yuvarlak: renk, içindeki gün sayısı ("Hiç" = hiç gidilmedi) ve yazı rengi (KARARLAR 112). */
export function visitPin(
  lastVisitAt: string | null,
  settings: VisitSettings,
  never: string,
): { color: string; text: string; textColor: string } {
  const age = visitAge(lastVisitAt);
  const color = settings.colors[visitTone(age, settings)];
  return { color, text: String(visitDays(age) ?? never), textColor: textColorOn(color) };
}
