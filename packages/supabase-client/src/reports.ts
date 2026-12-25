/** Raporlar (KARARLAR 76): ham satırlar sunucudan (RLS); hesap packages/shared/src/report.ts içinde. */
import { productLabel, type ReportData } from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Raw = {
  people: ReportData['people'];
  fields: {
    id: string;
    name: string;
    farmer_id: string;
    farmer: string;
    crop: string | null;
    area: number | null;
    last_visit: string | null;
  }[];
  visits: { field_id: string; at: string; by: string | null }[];
  plans: {
    id: string;
    farmer: string | null;
    field: string | null;
    guest: boolean;
    at: string;
    by: string | null;
    written: boolean;
    shared_by: (string | null)[] | null;
    cancelled: boolean;
    cancelled_by: string | null;
    products: string[];
  }[];
};

/** Tarihler 'YYYY-AA-GG', iki uç dahil (İstanbul günü); en çok 1 yıl. */
export async function getDealerReport(
  client: SupabaseClient<Database>,
  dealerId: string,
  from: string,
  to: string,
): Promise<ReportData> {
  const { data, error } = await client.rpc('dealer_report', {
    p_dealer_id: dealerId,
    p_from: from,
    p_to: to,
  });
  if (error) throw error;
  const r = data as unknown as Raw;
  return {
    people: r.people,
    fields: r.fields.map((f) => ({
      id: f.id,
      name: f.name,
      farmerId: f.farmer_id,
      farmer: f.farmer,
      crop: f.crop,
      area: f.area === null ? null : Number(f.area),
      lastVisit: f.last_visit,
    })),
    visits: r.visits.map((v) => ({ fieldId: v.field_id, at: v.at, by: v.by })),
    plans: r.plans.map(({ shared_by, cancelled_by, ...p }) => ({
      ...p,
      sharedBy: shared_by,
      cancelledBy: cancelled_by,
      products: p.products.map(productLabel), // hazır gübre adı seçili dilde (plans.ts ile aynı)
    })),
  };
}
