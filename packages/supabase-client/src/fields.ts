/**
 * Arazi / sera ve sezonlar — mobil ve web aynı fonksiyonları kullanır.
 * RLS: bayi üyeleri kendi bayisinin arazilerini okur/yazar; bağlı çiftçi yalnız okur.
 */
import { isBadId } from './bad-id';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;
export type WriteResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: 'network' | 'not_allowed' | 'unknown' };

export type Field = {
  id: string;
  dealerId: string;
  farmerId: string;
  name: string;
  areaDecare: number | null;
  crop: string | null;
  variety: string | null;
  plantedOn: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
  locationSetAt: string | null;
  notes: string | null;
};
export type FieldInput = {
  name: string;
  areaDecare: number | null;
  crop: string;
  variety: string;
  plantedOn: string | null;
  notes: string;
};

const COLUMNS =
  'id, dealer_id, farmer_id, name, area_decare, crop, variety, planted_on, latitude, longitude, location_accuracy_m, location_set_at, notes';
type Row = {
  id: string;
  dealer_id: string;
  farmer_id: string;
  name: string;
  area_decare: number | null;
  crop: string | null;
  variety: string | null;
  planted_on: string | null;
  latitude: number | null;
  longitude: number | null;
  location_accuracy_m: number | null;
  location_set_at: string | null;
  notes: string | null;
};
const toField = (r: Row): Field => ({
  id: r.id,
  dealerId: r.dealer_id,
  farmerId: r.farmer_id,
  name: r.name,
  areaDecare: r.area_decare === null ? null : Number(r.area_decare),
  crop: r.crop,
  variety: r.variety,
  plantedOn: r.planted_on,
  latitude: r.latitude,
  longitude: r.longitude,
  accuracyM: r.location_accuracy_m === null ? null : Number(r.location_accuracy_m),
  locationSetAt: r.location_set_at,
  notes: r.notes,
});

function failKey(error: { message?: string; code?: string } | null): 'network' | 'not_allowed' | 'unknown' {
  if (!error) return 'unknown';
  if (error.code === '42501') return 'not_allowed';
  if (/network|failed to fetch|fetch failed/i.test(error.message ?? '')) return 'network';
  return 'unknown';
}
async function guard<T extends object>(fn: () => Promise<WriteResult<T>>): Promise<WriteResult<T>> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}

const clean = (i: FieldInput) => ({
  name: i.name.trim().replace(/\s+/g, ' '),
  area_decare: i.areaDecare,
  crop: i.crop.trim() || null,
  variety: i.variety.trim() || null,
  planted_on: i.plantedOn,
  notes: i.notes.trim() || null,
});

export async function listFieldsByFarmer(client: Client, farmerId: string): Promise<Field[]> {
  const { data, error } = await client.from('fields').select(COLUMNS).eq('farmer_id', farmerId).order('name');
  if (error) throw error;
  return (data ?? []).map(toField);
}

/** Tek arazi. Yoksa null; internet/sunucu hatasında hata fırlatır (ekran "bulunamadı" demesin). */
export async function getField(client: Client, id: string): Promise<Field | null> {
  const { data, error } = await client.from('fields').select(COLUMNS).eq('id', id).maybeSingle();
  if (error && !isBadId(error)) throw error;
  return data ? toField(data) : null;
}

export function createField(client: Client, dealerId: string, farmerId: string, input: FieldInput) {
  return guard<{ field: Field }>(async () => {
    const { data, error } = await client
      .from('fields')
      .insert({ dealer_id: dealerId, farmer_id: farmerId, ...clean(input) })
      .select(COLUMNS)
      .single();
    return error || !data ? { ok: false, error: failKey(error) } : { ok: true, field: toField(data) };
  });
}

export function updateField(client: Client, id: string, input: FieldInput) {
  return guard(async () => {
    const { data, error } = await client.from('fields').update(clean(input)).eq('id', id).select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  });
}

/** "Konumu işaretle": telefonun o anki konumu. Kim/ne zaman bilgisini sunucu yazar. */
export function setFieldLocation(
  client: Client,
  id: string,
  lat: number,
  lng: number,
  accuracyM: number | null,
) {
  return guard<{ field: Field }>(async () => {
    const { data, error } = await client
      .from('fields')
      .update({
        latitude: lat,
        longitude: lng,
        location_accuracy_m: accuracyM === null ? null : Math.round(accuracyM * 10) / 10,
      })
      .eq('id', id)
      .select(COLUMNS);
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true, field: toField(data[0]!) } : { ok: false, error: 'not_allowed' };
  });
}

export type MyField = Field & { dealerName: string | null; farmerName: string | null };

/**
 * Çiftçi rolü: bu hesabın bağlantı koduyla bağlandığı çiftçi kayıtlarının arazileri.
 * Yalnız RLS'e bırakılmaz: aynı kişi bayi üyesiyse RLS bayinin bütün arazilerini gösterir; çiftçi ekranında
 * yalnız kendisine bağlı kayıtlar görünmeli (Ramazan'ın denemesinde bulundu, 2026-12-08).
 */
export async function listMyFieldsAsFarmer(client: Client): Promise<MyField[]> {
  const { data: auth } = await client.auth.getSession();
  const userId = auth.session?.user.id;
  if (!userId) return [];
  const links = await client.from('farmer_links').select('farmer_id').eq('user_id', userId);
  if (links.error) throw links.error;
  const farmerIds = (links.data ?? []).map((l) => l.farmer_id);
  if (farmerIds.length === 0) return [];
  const { data, error } = await client
    .from('fields')
    .select(`${COLUMNS}, farmers(full_name, dealers(name))`)
    .in('farmer_id', farmerIds)
    .order('name');
  if (error) throw error;
  return (data ?? []).map((r) => ({
    ...toField(r),
    farmerName: r.farmers?.full_name ?? null,
    dealerName: r.farmers?.dealers?.name ?? null,
  }));
}

export type Season = {
  id: string;
  name: string;
  crop: string | null;
  variety: string | null;
  startedOn: string | null;
  endedOn: string | null;
};
export type SeasonInput = { name: string; crop: string; variety: string; startedOn: string | null };

export async function listSeasons(client: Client, fieldId: string): Promise<Season[]> {
  const { data, error } = await client
    .from('seasons')
    .select('id, name, crop, variety, started_on, ended_on')
    .eq('field_id', fieldId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    crop: s.crop,
    variety: s.variety,
    startedOn: s.started_on,
    endedOn: s.ended_on,
  }));
}

export function createSeason(client: Client, dealerId: string, fieldId: string, input: SeasonInput) {
  return guard(async () => {
    const { error } = await client.from('seasons').insert({
      dealer_id: dealerId,
      field_id: fieldId,
      name: input.name.trim(),
      crop: input.crop.trim() || null,
      variety: input.variety.trim() || null,
      started_on: input.startedOn,
    });
    return error ? { ok: false, error: failKey(error) } : { ok: true };
  });
}
