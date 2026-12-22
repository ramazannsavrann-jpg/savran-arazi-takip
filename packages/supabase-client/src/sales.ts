/**
 * Çiftçi satış takibi — "Satışlarım" (ISTEKLER 32). RLS: yalnız sahibi okur/yazar; bayi ve yönetici göremez.
 * Sahip (owner_id) sunucuda oturumdan yazılır. Tutarlar @savran/shared sales.ts ile hesaplanır.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;
export type SalesWriteError = 'network' | 'not_allowed' | 'invalid' | 'unknown';
export type SalesResult<T = object> = ({ ok: true } & T) | { ok: false; error: SalesWriteError };

export type SaleSeason = {
  id: string;
  name: string;
  endsOn: string;
  currency: string;
  createdAt: string;
};
export type SaleRecord = {
  id: string;
  seasonId: string;
  soldOn: string;
  quantity: number;
  unit: 'kg' | 'lb' | 'kasa' | 'adet';
  unitPrice: number;
  channel: 'broker' | 'direct';
  commissionPct: number;
  createdAt: string;
};
export type SaleInput = Omit<SaleRecord, 'id' | 'createdAt'>;

const SEASON_COLUMNS = 'id, name, ends_on, currency, created_at';
const SALE_COLUMNS =
  'id, season_id, sold_on, quantity, unit, unit_price, channel, commission_pct, created_at';

type SeasonRow = { id: string; name: string; ends_on: string; currency: string; created_at: string };
type SaleRow = {
  id: string;
  season_id: string;
  sold_on: string;
  quantity: number;
  unit: string;
  unit_price: number;
  channel: string;
  commission_pct: number;
  created_at: string;
};

const toSeason = (r: SeasonRow): SaleSeason => ({
  id: r.id,
  name: r.name,
  endsOn: r.ends_on,
  currency: r.currency,
  createdAt: r.created_at,
});
const toSale = (r: SaleRow): SaleRecord => ({
  id: r.id,
  seasonId: r.season_id,
  soldOn: r.sold_on,
  quantity: Number(r.quantity),
  unit: r.unit as SaleRecord['unit'],
  unitPrice: Number(r.unit_price),
  channel: r.channel as SaleRecord['channel'],
  commissionPct: Number(r.commission_pct),
  createdAt: r.created_at,
});

function failKey(error: { message?: string; code?: string } | null): SalesWriteError {
  if (!error) return 'unknown';
  if (error.code === '42501') return 'not_allowed';
  if (error.code === '23514' || error.code === '23503' || error.code === '22P02') return 'invalid';
  if (/network|failed to fetch|fetch failed|load failed/i.test(error.message ?? '')) return 'network';
  return 'unknown';
}
async function guard<T extends object>(fn: () => Promise<SalesResult<T>>): Promise<SalesResult<T>> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}

/** Bütün sezonlar ve satışlar (kişinin kendi kayıtları; RLS zaten başkasınınkini göstermez). */
export async function listMySales(client: Client): Promise<{ seasons: SaleSeason[]; sales: SaleRecord[] }> {
  const [seasons, sales] = await Promise.all([
    client.from('sale_seasons').select(SEASON_COLUMNS).order('ends_on', { ascending: false }),
    client
      .from('sales')
      .select(SALE_COLUMNS)
      .order('sold_on', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);
  if (seasons.error) throw seasons.error;
  if (sales.error) throw sales.error;
  return { seasons: (seasons.data ?? []).map(toSeason), sales: (sales.data ?? []).map(toSale) };
}

export function createSaleSeason(client: Client, input: { name: string; endsOn: string; currency: string }) {
  return guard<{ season: SaleSeason }>(async () => {
    const { data, error } = await client
      .from('sale_seasons')
      .insert({ name: input.name, ends_on: input.endsOn, currency: input.currency })
      .select(SEASON_COLUMNS)
      .single();
    return error || !data ? { ok: false, error: failKey(error) } : { ok: true, season: toSeason(data) };
  });
}

export function updateSaleSeason(client: Client, id: string, input: { name?: string; endsOn?: string }) {
  return guard(async () => {
    const patch: { name?: string; ends_on?: string } = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.endsOn !== undefined) patch.ends_on = input.endsOn;
    const { data, error } = await client.from('sale_seasons').update(patch).eq('id', id).select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  });
}

export function deleteSaleSeason(client: Client, id: string) {
  return guard(async () => {
    const { data, error } = await client.from('sale_seasons').delete().eq('id', id).select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  });
}

const saleRow = (i: SaleInput) => ({
  season_id: i.seasonId,
  sold_on: i.soldOn,
  quantity: i.quantity,
  unit: i.unit,
  unit_price: i.unitPrice,
  channel: i.channel,
  commission_pct: i.channel === 'direct' ? 0 : i.commissionPct,
});

export function createSale(client: Client, input: SaleInput) {
  return guard<{ sale: SaleRecord }>(async () => {
    const { data, error } = await client.from('sales').insert(saleRow(input)).select(SALE_COLUMNS).single();
    return error || !data ? { ok: false, error: failKey(error) } : { ok: true, sale: toSale(data) };
  });
}

export function updateSale(client: Client, id: string, input: SaleInput) {
  return guard(async () => {
    const { data, error } = await client.from('sales').update(saleRow(input)).eq('id', id).select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  });
}

/** Başka karta taşı: yalnız sezon değişir. */
export function moveSale(client: Client, id: string, seasonId: string) {
  return guard(async () => {
    const { data, error } = await client
      .from('sales')
      .update({ season_id: seasonId })
      .eq('id', id)
      .select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  });
}

export function deleteSale(client: Client, id: string) {
  return guard(async () => {
    const { data, error } = await client.from('sales').delete().eq('id', id).select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  });
}
