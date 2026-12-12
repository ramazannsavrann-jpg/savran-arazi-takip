/**
 * İlaç Bilgisi: ortak, salt okunur veri (Bakanlık BKÜ son ilaçlama–hasat süresi + domates için bombus
 * + biber için yararlı böcek).
 * Giriş yapmış herkes okur, kimse yazamaz (RLS + yalnız SELECT izni). Yükleme sunucuda yapılır.
 */
import {
  BENEFICIAL_SPECIES,
  isPesticideCropGroup,
  trFold,
  type BeneficialInfo,
  type BeneficialSpecies,
  type BeneficialStatus,
  type BumblebeeKind,
  type PesticideCard,
  type PesticideCropGroup,
} from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;

const COLUMNS =
  'id, registration_id, trade_name, active_ingredient, crop, crop_group, pests, harvest_min, harvest_max, harvest_missing, harvest_texts, bumblebee_kind, bumblebee_days, bumblebee_warning, beneficial_orius, beneficial_orius_wait, beneficial_swirskii, beneficial_swirskii_wait, beneficial_persimilis, beneficial_persimilis_wait, beneficial_aphidius, beneficial_aphidius_wait, beneficial_nesidiocoris, beneficial_nesidiocoris_wait';

type Row = {
  id: number;
  registration_id: number;
  trade_name: string;
  active_ingredient: string;
  crop: string;
  crop_group: string | null;
  pests: string[];
  harvest_min: number | null;
  harvest_max: number | null;
  harvest_missing: boolean;
  harvest_texts: string[];
  bumblebee_kind: string | null;
  bumblebee_days: number | null;
  bumblebee_warning: string | null;
} & Partial<Record<`beneficial_${BeneficialSpecies}`, string | null>> &
  Partial<Record<`beneficial_${BeneficialSpecies}_wait`, number | string | null>>;

const num = (v: number | string | null | undefined) => (v === null || v === undefined ? null : Number(v));

const toStatus = (v: string | null | undefined): BeneficialStatus | null =>
  v === 'ok' || v === 'caution' || v === 'no' ? v : null;

/** Yalnız biber kartlarında yararlı böcek bilgisi gösterilir. */
const toBeneficials = (r: Row): Record<BeneficialSpecies, BeneficialInfo> | null => {
  if (r.crop_group !== 'biber') return null;
  return Object.fromEntries(
    BENEFICIAL_SPECIES.map((sp) => [
      sp,
      { status: toStatus(r[`beneficial_${sp}`]), waitDays: num(r[`beneficial_${sp}_wait`]) },
    ]),
  ) as Record<BeneficialSpecies, BeneficialInfo>;
};

export const toPesticideCard = (r: Row): PesticideCard => ({
  id: r.id,
  registrationId: r.registration_id,
  tradeName: r.trade_name,
  activeIngredient: r.active_ingredient,
  crop: r.crop,
  cropGroup: isPesticideCropGroup(r.crop_group) ? r.crop_group : null,
  pests: r.pests ?? [],
  harvestMin: num(r.harvest_min),
  harvestMax: num(r.harvest_max),
  harvestMissing: r.harvest_missing,
  harvestTexts: r.harvest_texts ?? [],
  bumblebee: r.bumblebee_kind
    ? {
        kind: r.bumblebee_kind as BumblebeeKind,
        days: num(r.bumblebee_days),
        warning: r.bumblebee_warning,
      }
    : null,
  beneficials: toBeneficials(r),
});

export const PESTICIDE_PAGE_SIZE = 30;

/** Arama: ticari isim veya etkili madde (Türkçe karaktersiz), bitki grubu, zararlı. Sıra: ticari isim, bitki. */
export async function searchPesticides(
  client: Client,
  opts: {
    query?: string;
    cropGroup?: PesticideCropGroup | null;
    pest?: string | null;
    /** Yalnız biber: seçilen yararlı böceklerin hepsi için "sıkılabilir" olanlar. */
    safeFor?: readonly BeneficialSpecies[];
    offset?: number;
    limit?: number;
  } = {},
): Promise<PesticideCard[]> {
  const limit = Math.min(Math.max(opts.limit ?? PESTICIDE_PAGE_SIZE, 1), 200);
  const offset = Math.max(opts.offset ?? 0, 0);
  let q = client.from('pesticide_cards').select(COLUMNS);
  if (opts.cropGroup) q = q.eq('crop_group', opts.cropGroup);
  if (opts.pest) q = q.contains('pests', [opts.pest]);
  if (opts.cropGroup === 'biber') {
    for (const sp of opts.safeFor ?? []) q = q.eq(`beneficial_${sp}`, 'ok');
  }
  const folded = trFold(opts.query ?? '');
  if (folded) q = q.like('search_text', `%${folded.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  const { data, error } = await q
    .order('trade_name')
    .order('crop')
    .order('id')
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return ((data ?? []) as Row[]).map(toPesticideCard);
}

/** Zararlı/hastalık seçim listesi (bitki grubu boşsa tüm bitkiler). */
export async function listPesticidePests(
  client: Client,
  cropGroup?: PesticideCropGroup | null,
): Promise<string[]> {
  const { data, error } = await client.rpc('pesticide_pests', cropGroup ? { p_crop_group: cropGroup } : {});
  if (error) throw error;
  return (data ?? []) as string[];
}

/** Verinin Bakanlık sitesinden çekildiği gün (YYYY-AA-GG); veri yüklenmemişse null. */
export async function getPesticideSourceDate(client: Client): Promise<string | null> {
  const { data, error } = await client.from('pesticide_dataset').select('source_date').maybeSingle();
  if (error) throw error;
  return data?.source_date ?? null;
}
