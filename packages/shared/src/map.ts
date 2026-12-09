import { isVisitStale, type VisitAge } from './visit';

/**
 * Harita (Faz 12): ziyaret rengi, rota sıralaması ve çok duraklı yol tarifi bağlantısı.
 * Harita altyapısı MapLibre + OpenFreeMap (ücretsiz, anahtarsız; KARARLAR 40). Yol tarifi Google Haritalar bağlantısı.
 */
export type LatLng = { lat: number; lng: number };
export type VisitTone = 'recent' | 'stale' | 'never';

/** İğne renkleri: son 7 gün yeşil, 7+ gün turuncu, hiç gidilmemiş kırmızı (gün sayısı STALE_VISIT_DAYS). */
export const VISIT_COLORS: Record<VisitTone, string> = {
  recent: '#2E7D32',
  stale: '#B54708',
  never: '#B42318',
};

export function visitTone(age: VisitAge): VisitTone {
  if (age.kind === 'never') return 'never';
  return isVisitStale(age) ? 'stale' : 'recent';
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
