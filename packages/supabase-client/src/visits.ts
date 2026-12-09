/**
 * Ziyaret takibi (Faz 9) — mobil ve web aynı fonksiyonları kullanır.
 * RLS: yalnız bayi üyeleri ziyaret görür; çiftçi görmez. Şimdilik ayrı ziyaret kaydı yok:
 * yeni gübreleme planı yazılınca o araziye ziyaret sunucuda otomatik yazılır (KARARLAR 37).
 */
import { STALE_VISIT_DAYS } from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;
export type VisitFilter = 'all' | 'never' | 'stale';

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
    p_stale_days: input.staleDays ?? STALE_VISIT_DAYS,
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

export type MapField = FieldVisitSummary & { lat: number; lng: number };

/**
 * Harita (Faz 12): konumu kayıtlı araziler + son ziyaret (renk için). Konumsuz arazi sayısı ayrıca döner.
 */
export async function listMapFields(
  client: Client,
  dealerId: string,
): Promise<{ fields: MapField[]; withoutLocation: number }> {
  const [summary, located] = await Promise.all([
    listFieldVisits(client, { dealerId }),
    client
      .from('fields')
      .select('id, latitude, longitude')
      .eq('dealer_id', dealerId)
      .not('latitude', 'is', null)
      .not('longitude', 'is', null),
  ]);
  if (located.error) throw located.error;
  const pos = new Map((located.data ?? []).map((r) => [r.id, { lat: r.latitude!, lng: r.longitude! }]));
  const fields: MapField[] = [];
  for (const s of summary) {
    const p = pos.get(s.fieldId);
    if (p) fields.push({ ...s, ...p });
  }
  return { fields, withoutLocation: summary.length - fields.length };
}
