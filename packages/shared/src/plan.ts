/**
 * Gübreleme planlaması — saf yardımcılar (mobil, web ve testler ortak kullanır).
 * Kural: yalnızca DEKAR BAŞINA miktar; toplam miktar hesaplanmaz.
 */
import { isAmountUnit, parseNumberTr, type AmountUnit } from './format';

/** Dekara miktar üst sınırı (veritabanı numeric(10,3)). */
export const MAX_DOSE = 9_999_999;

/**
 * Dekara miktarı okur: "2", "2,5", "0,25", "1.250" (Türkçe binlik) ve yaşlı kullanıcının sık yazdığı
 * "2.5" (nokta ondalık). 0, eksi veya geçersiz → null. En fazla 3 ondalık (yuvarlanır).
 */
export function parseDose(input: string): number | null {
  const s = input.trim().replace(/\s/g, '');
  if (!s) return null;
  const n = /^\d+\.\d{1,2}$/.test(s) ? Number(s) : parseNumberTr(s);
  if (n === null || !Number.isFinite(n)) return null;
  const rounded = Math.round(n * 1000) / 1000;
  if (rounded <= 0 || rounded > MAX_DOSE) return null;
  return rounded;
}

/** Plan yazma ekranındaki bir gübre satırı. */
export type DraftItem = {
  productId: string;
  productName: string;
  dose: number;
  unit: AmountUnit;
  brand?: string | null;
};
export type DraftStage = { items: DraftItem[] };

export type PlanValidation = 'plan_empty' | 'stage_empty' | null;

/** Kaydetmeden önce: en az bir sulama, her sulamada en az bir gübre. */
export function validateStages(stages: DraftStage[]): PlanValidation {
  if (stages.every((s) => s.items.length === 0)) return 'plan_empty';
  if (stages.some((s) => s.items.length === 0)) return 'stage_empty';
  return null;
}

/** Sunucuya giden biçim (save_plan_draft p_stages). */
export function stagesPayload(stages: DraftStage[]) {
  return stages.map((s) => ({
    items: s.items.map((i) => ({
      product_id: i.productId,
      dose: i.dose,
      unit: i.unit,
      ...(i.brand?.trim() ? { brand: i.brand.trim() } : {}),
    })),
  }));
}

export type VersionFlags = {
  lockedAt: string | null;
  sentAt: string | null;
  whatsappSharedAt: string | null;
};

/** Sürümün durumu: taslak → uygulamaya gönderildi ve/veya WhatsApp'ta paylaşıldı (ekranda ayrı yazılır — KARARLAR 54). */
export type PlanStatus = 'draft' | 'sent' | 'shared' | 'sent_shared';

export function planStatus(v: VersionFlags): PlanStatus {
  if (!v.lockedAt) return 'draft';
  if (v.sentAt && v.whatsappSharedAt) return 'sent_shared';
  if (v.whatsappSharedAt) return 'shared';
  return 'sent';
}

export const PLAN_ERROR_KEYS = [
  'plan_empty',
  'stage_empty',
  'invalid_item',
  'invalid_dose',
  'plan_cancelled',
  'plan_stale',
  'farmer_inactive',
  'not_found',
  'not_allowed',
  'network',
  'unknown',
] as const;
export type PlanErrorKey = (typeof PLAN_ERROR_KEYS)[number];

/** Sunucu hatasını ekranda gösterilecek anahtara çevirir. */
export function planErrorKey(error: { message?: string; code?: string } | null | undefined): PlanErrorKey {
  if (!error) return 'unknown';
  const msg = error.message ?? '';
  if ((PLAN_ERROR_KEYS as readonly string[]).includes(msg)) return msg as PlanErrorKey;
  if (error.code === '42501') return 'not_allowed';
  if (error.code === '23514' && /[iİ]ptal/.test(msg)) return 'plan_cancelled';
  if (error.code === '23503') return 'invalid_item';
  if (/network|failed to fetch|fetch failed/i.test(msg)) return 'network';
  return 'unknown';
}

/** Birim değeri veritabanından gelir; bilinmiyorsa kg sayılmaz, hata atılır (sessiz yanlış birim olmasın). */
export function toUnit(value: string): AmountUnit {
  if (!isAmountUnit(value)) throw new RangeError(`Bilinmeyen birim: ${value}`);
  return value;
}

const ISTANBUL_OFFSET_MS = 3 * 3600 * 1000;

/** İstanbul'da bugünün tarihi "YYYY-MM-DD" (Türkiye 2016'dan beri sabit UTC+3). */
export function istanbulToday(now: Date = new Date()): string {
  return new Date(now.getTime() + ISTANBUL_OFFSET_MS).toISOString().slice(0, 10);
}

/** Bir zaman damgasının İstanbul günü "YYYY-MM-DD". */
export function istanbulDayOf(ts: string): string {
  return istanbulToday(new Date(ts));
}

/**
 * Çiftçi Planlarım (Ramazan, 2026-12-09): her arazinin en yeni planı üstte; aynı arazinin daha eski planları
 * "Eski planlar"a ayrılır (silinmez, süre dolmaz). Sıra: en yeni önce (activityAt azalan).
 */
export function splitLatestPerField<
  T extends { fieldId: string | null; activityAt: string; planId?: string },
>(plans: readonly T[]): { latest: T[]; older: T[] } {
  const sorted = [...plans].sort((a, b) =>
    a.activityAt < b.activityAt ? 1 : a.activityAt > b.activityAt ? -1 : 0,
  );
  const seen = new Set<string>();
  const latest: T[] = [];
  const older: T[] = [];
  for (const p of sorted) {
    // Arazisiz (kayıtsız) planın kendi anahtarı olur; çiftçi bunları zaten görmez.
    const key = p.fieldId ?? `plan:${p.planId ?? p.activityAt}`;
    if (seen.has(key)) older.push(p);
    else {
      seen.add(key);
      latest.push(p);
    }
  }
  return { latest, older };
}

/** "2026-12-07" + (-1) → "2026-12-06" */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Zaman damgası → İstanbul saati "14:05". */
export function formatTrTimeOfTimestamp(ts: string | null | undefined): string {
  if (!ts) return '';
  const ms = Date.parse(ts);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms + ISTANBUL_OFFSET_MS).toISOString().slice(11, 16);
}

/**
 * Plan yazma ekranı (Ramazan, 2026-12-08): gübreler katalogdan topluca seçilir, dekara miktar her gübrenin
 * yanına yazılır. Ekranda miktar henüz yazılmamış olabilir; bu yüzden metin olarak tutulur.
 */
export type EditItem = {
  key: string;
  productId: string;
  productName: string;
  doseText: string;
  unit: AmountUnit;
  brand: string;
};
export type EditStage = { items: EditItem[] };

export function toEditStages(
  stages: DraftStage[],
  newKey: () => string,
  format: (n: number) => string,
): EditStage[] {
  return stages.map((s) => ({
    items: s.items.map((i) => ({
      key: newKey(),
      productId: i.productId,
      productName: i.productName,
      doseText: format(i.dose),
      unit: i.unit,
      brand: i.brand ?? '',
    })),
  }));
}

/** Seçilen ürünleri sulamaya ekler (aynı sulamada zaten olan ürün tekrar eklenmez). Birim her zaman kg (KARARLAR 36). */
export function addProductsToStage(
  stages: EditStage[],
  stageIndex: number,
  products: { id: string; name: string }[],
  newKey: () => string,
  unit: AmountUnit,
): EditStage[] {
  return stages.map((s, i) => {
    if (i !== stageIndex) return s;
    const have = new Set(s.items.map((it) => it.productId));
    const added = products
      .filter((p) => !have.has(p.id))
      .map((p) => ({ key: newKey(), productId: p.id, productName: p.name, doseText: '', unit, brand: '' }));
    return { items: [...s.items, ...added] };
  });
}

/** Kaydetmeden önce: miktarı boş/geçersiz satırların anahtarları ve sunucuya gidecek plan. */
export function fromEditStages(stages: EditStage[]): { stages: DraftStage[]; invalidKeys: string[] } {
  const invalidKeys: string[] = [];
  const out = stages.map((s) => ({
    items: s.items.flatMap((it) => {
      const dose = parseDose(it.doseText);
      if (dose === null) {
        invalidKeys.push(it.key);
        return [];
      }
      return [
        {
          productId: it.productId,
          productName: it.productName,
          dose,
          unit: it.unit,
          brand: it.brand.trim() || null,
        },
      ];
    }),
  }));
  return { stages: out, invalidKeys };
}

/** Listede/başlıkta çiftçi adı: kayıtsız planda "Kayıtsız çiftçi · İsim" (isim isteğe bağlı). */
export function planFarmerLabel(
  p: { farmerId: string | null; farmerName: string | null },
  guestLabel: (name: string | null) => string,
): string {
  if (p.farmerId) return p.farmerName ?? '';
  const n = (p.farmerName ?? '').trim();
  return guestLabel(n || null);
}
