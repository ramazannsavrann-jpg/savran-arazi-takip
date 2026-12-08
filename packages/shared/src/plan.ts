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
  if (stages.length === 0) return 'plan_empty';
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

/** Sürümün durumu: taslak → gönderildi ve/veya WhatsApp'ta paylaşıldı (ekranda ikisi de "Gönderildi"). */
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
