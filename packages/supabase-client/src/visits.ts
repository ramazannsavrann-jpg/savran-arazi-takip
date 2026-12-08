/**
 * Ziyaret takibi (Faz 9) — mobil ve web aynı fonksiyonları kullanır.
 * RLS: yalnız bayi üyeleri ziyaret okur/yazar; çiftçi görmez. Ziyareti yapan sunucuda oturumdan yazılır.
 * Ziyaret silinmez.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;
export type VisitFilter = 'all' | 'never' | 'stale';
export type VisitError = 'network' | 'not_allowed' | 'unknown';

export type FieldVisitSummary = {
  fieldId: string;
  fieldName: string;
  crop: string | null;
  areaDecare: number | null;
  farmerId: string;
  farmerName: string;
  lastVisitAt: string | null;
  lastVisitorName: string | null;
  lastNote: string | null;
  visitCount: number;
};

export type Visit = { id: string; visitedAt: string; visitorName: string | null; note: string | null };

function errorKey(error: { message?: string; code?: string } | null): VisitError {
  if (!error) return 'unknown';
  if (error.code === '42501' || error.code === '23503') return 'not_allowed';
  if (/network|failed to fetch|fetch failed/i.test(error.message ?? '')) return 'network';
  return 'unknown';
}

/** Ziyaret ekranı / çiftçi detayı: arazilerin son ziyaret özeti (hiç gidilmeyen önce). */
export async function listFieldVisits(
  client: Client,
  input: { dealerId: string; filter?: VisitFilter; query?: string; farmerId?: string; staleDays?: number },
): Promise<FieldVisitSummary[]> {
  const { data, error } = await client.rpc('list_field_visits', {
    p_dealer_id: input.dealerId,
    p_filter: input.filter ?? 'all',
    p_query: input.query?.trim() || (null as unknown as string),
    p_farmer_id: input.farmerId ?? (null as unknown as string),
    p_stale_days: input.staleDays ?? 30,
  });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    fieldId: r.field_id,
    fieldName: r.field_name,
    crop: r.crop,
    areaDecare: r.area_decare === null ? null : Number(r.area_decare),
    farmerId: r.farmer_id,
    farmerName: r.farmer_name,
    lastVisitAt: r.last_visit_at,
    lastVisitorName: r.last_visitor_name,
    lastNote: r.last_note,
    visitCount: r.visit_count,
  }));
}

/** Arazinin ziyaret geçmişi (en yeni önce). */
export async function listVisitsForField(client: Client, fieldId: string, limit = 50): Promise<Visit[]> {
  const { data, error } = await client
    .from('visits')
    .select('id, visited_at, note, profiles(full_name)')
    .eq('field_id', fieldId)
    .order('visited_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    visitedAt: r.visited_at,
    note: r.note,
    visitorName: (r.profiles as { full_name: string | null } | null)?.full_name ?? null,
  }));
}

/** Ziyaret kaydet: tarih-saat = şimdi (sunucu), ziyaret eden = oturumdaki kişi (sunucu). */
export async function recordVisit(
  client: Client,
  input: { dealerId: string; fieldId: string; note?: string },
): Promise<{ ok: true } | { ok: false; error: VisitError }> {
  try {
    const note = (input.note ?? '').trim().slice(0, 2000) || null;
    const { error } = await client
      .from('visits')
      .insert({ dealer_id: input.dealerId, field_id: input.fieldId, note });
    return error ? { ok: false, error: errorKey(error) } : { ok: true };
  } catch (e) {
    return { ok: false, error: errorKey(e as { message?: string }) };
  }
}
