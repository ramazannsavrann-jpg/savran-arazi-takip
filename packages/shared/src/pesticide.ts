import { formatNumberTr } from './format';

/**
 * İlaç Bilgisi (Bakanlık BKÜ hasat arası süresi + domates için bombus bekleme süresi).
 * Salt okunur bilgi: doz ve ruhsat durumu gösterilmez. Bombus bilgisinin kaynağı (firma adı) yazılmaz.
 * Metin kalıpları @savran/i18n `tr.pesticides` içindedir; burada yalnız birleştirilir.
 */

/** Sera sebzeleri; "salatalik" grubu ekranda "Hıyar" yazar (Bakanlık kaydında "HIYAR"). Diğer bitkiler grupsuzdur ("Tümü"). */
export const PESTICIDE_CROP_GROUPS = ['domates', 'biber', 'salatalik', 'patlican', 'kabak'] as const;
export type PesticideCropGroup = (typeof PESTICIDE_CROP_GROUPS)[number];

export const isPesticideCropGroup = (v: unknown): v is PesticideCropGroup =>
  (PESTICIDE_CROP_GROUPS as readonly unknown[]).includes(v);

/**
 * Bitki düğmesindeki küçük simge (Ramazan'ın isteği, 2026-12-12). Kabak için standart emoji
 * olmadığından null: uygulama ve web kendi çizdiği küçük kabak simgesini gösterir.
 */
export const PESTICIDE_CROP_EMOJI: Record<PesticideCropGroup, string | null> = {
  domates: '🍅',
  biber: '🌶️',
  salatalik: '🥒',
  patlican: '🍆',
  kabak: null,
};

/** Bombus kutusunun başındaki simge. */
export const BUMBLEBEE_EMOJI = '🐝';

export type BumblebeeKind = 'remove' | 'close' | 'compatible' | 'wait' | 'warning';

/**
 * Yararlı böcekler (yalnız biber kartlarında; Kumluca'da yararlı böcek bibere salınıyor).
 * Sıra = ekrandaki sıra. Varsayılan seçili: Orius + Swirskii (biber serasında en çok salınanlar).
 */
export const BENEFICIAL_SPECIES = ['orius', 'swirskii', 'persimilis', 'aphidius', 'nesidiocoris'] as const;
export type BeneficialSpecies = (typeof BENEFICIAL_SPECIES)[number];
export const DEFAULT_BENEFICIALS: BeneficialSpecies[] = ['orius', 'swirskii'];

/** ok = sıkılabilir, caution = dikkatli (az zararlı), no = sıkılmaz; null = bilgi yok. */
export type BeneficialStatus = 'ok' | 'caution' | 'no';
export type BeneficialInfo = { status: BeneficialStatus | null; waitDays: number | null };

export const isBeneficialSpecies = (v: unknown): v is BeneficialSpecies =>
  (BENEFICIAL_SPECIES as readonly unknown[]).includes(v);

export type PesticideCard = {
  id: number;
  registrationId: number;
  tradeName: string;
  activeIngredient: string;
  /** Bakanlık kaydındaki bitki adı (ör. "DOMATES (Sera)"). */
  crop: string;
  cropGroup: PesticideCropGroup | null;
  pests: string[];
  harvestMin: number | null;
  harvestMax: number | null;
  /** Bazı zararlılar için süre yazılmamış. */
  harvestMissing: boolean;
  /** Bakanlığın sayıya çevrilemeyen süre yazıları, olduğu gibi. */
  harvestTexts: string[];
  /** Yalnız domates kartlarında; bilgi yoksa null (satır gösterilmez). */
  bumblebee: { kind: BumblebeeKind; days: number | null; warning: string | null } | null;
  /** Yalnız biber kartlarında; diğer bitkilerde null. */
  beneficials: Record<BeneficialSpecies, BeneficialInfo> | null;
};

export type PesticideTexts = {
  harvestDays: (days: string) => string;
  harvestVaries: (maxDays: string) => string;
  harvestNone: string;
  bumblebeeRemove: (days: string) => string;
  bumblebeeRemoveNow: string;
  bumblebeeClose: (days: string) => string;
  bumblebeeCloseNow: string;
  bumblebeeCompatible: string;
  bumblebeeCompatibleWait: (days: string) => string;
  bumblebeeWait: (days: string) => string;
  morePests: (count: number) => string;
};

const days = (n: number) => formatNumberTr(n, 1);

/** "Hasat arası süre" satırının değeri. Veri uydurulmaz: süre yoksa "Bakanlık kaydında süre yok". */
export function harvestLabel(
  card: Pick<PesticideCard, 'harvestMin' | 'harvestMax' | 'harvestMissing' | 'harvestTexts'>,
  t: PesticideTexts,
): string {
  const texts = card.harvestTexts.filter((s) => s.trim() !== '');
  if (card.harvestMax === null || card.harvestMin === null) {
    return texts.length > 0 ? texts.join(', ') : t.harvestNone;
  }
  if (card.harvestMin === card.harvestMax && !card.harvestMissing && texts.length === 0) {
    return t.harvestDays(days(card.harvestMax));
  }
  const varies = t.harvestVaries(days(card.harvestMax));
  return texts.length > 0 ? `${varies}; ${texts.join(', ')}` : varies;
}

export type BumblebeeLine = { tone: 'ok' | 'warn'; text: string };

/** Bombus satırı: yeşil (bilgi var) veya sarı (uyarı metni aynen). Bilgi yoksa null. */
export function bumblebeeLine(
  bumblebee: PesticideCard['bumblebee'],
  t: PesticideTexts,
): BumblebeeLine | null {
  if (!bumblebee) return null;
  const d = bumblebee.days;
  switch (bumblebee.kind) {
    case 'warning':
      return bumblebee.warning ? { tone: 'warn', text: bumblebee.warning } : null;
    case 'remove':
      if (d === null) return null;
      return { tone: 'ok', text: d === 0 ? t.bumblebeeRemoveNow : t.bumblebeeRemove(days(d)) };
    case 'close':
      if (d === null) return null;
      return { tone: 'ok', text: d === 0 ? t.bumblebeeCloseNow : t.bumblebeeClose(days(d)) };
    case 'wait':
      return d === null ? null : { tone: 'ok', text: t.bumblebeeWait(days(d)) };
    case 'compatible':
      return { tone: 'ok', text: d ? t.bumblebeeCompatibleWait(days(d)) : t.bumblebeeCompatible };
    default:
      return null;
  }
}

const lowerTr = (s: string) => s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
const upperFirstTr = (s: string) => {
  const c = s.charAt(0);
  const up = c === 'i' ? 'İ' : c === 'ı' ? 'I' : c.toUpperCase();
  return up + s.slice(1);
};

/** "DOMATES (sera)" → "Domates (Sera)", "BİBER" → "Biber". */
export function cropLabel(crop: string): string {
  return lowerTr(crop.trim())
    .split(/(\s+|\()/)
    .map((part) => (/^\s+$|^\($/.test(part) || part === '' ? part : upperFirstTr(part)))
    .join('');
}

/** Zararlı/hastalık listesi: ilk `max` tanesi, kalanı "ve N zararlı daha". */
export function pestSummary(pests: string[], t: PesticideTexts, max = 5): string {
  if (pests.length <= max) return pests.join(', ');
  return `${pests.slice(0, max).join(', ')} ${t.morePests(pests.length - max)}`;
}

export type BeneficialTexts = {
  statusOk: string;
  statusCaution: string;
  statusNo: string;
  statusUnknown: string;
  waitBeforeRelease: (days: string) => string;
};

export type BeneficialLine = {
  tone: 'ok' | 'caution' | 'no' | 'unknown';
  label: string;
  note: string | null;
};

/** Bir yararlı böcek satırı: renk tonu, durum yazısı ve (sıkılmaz + gün biliniyorsa) bekleme notu. */
export function beneficialLine(info: BeneficialInfo | undefined | null, t: BeneficialTexts): BeneficialLine {
  switch (info?.status) {
    case 'ok':
      return { tone: 'ok', label: t.statusOk, note: null };
    case 'caution':
      return { tone: 'caution', label: t.statusCaution, note: null };
    case 'no':
      return {
        tone: 'no',
        label: t.statusNo,
        note: info.waitDays ? t.waitBeforeRelease(days(info.waitDays)) : null,
      };
    default:
      return { tone: 'unknown', label: t.statusUnknown, note: null };
  }
}

/** Seçili yararlıların hepsi için "sıkılabilir" mi? (Ekrandaki süzgeçle aynı kural.) */
export function safeForAll(
  card: Pick<PesticideCard, 'beneficials'>,
  species: readonly BeneficialSpecies[],
): boolean {
  if (!card.beneficials || species.length === 0) return false;
  return species.every((sp) => card.beneficials?.[sp]?.status === 'ok');
}
