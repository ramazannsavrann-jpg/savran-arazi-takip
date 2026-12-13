/**
 * Bayi başvurusu, çalışan yönetimi ve yönetici onayı — mobil ve web aynı fonksiyonları kullanır.
 * Yetki sunucudaki fonksiyonlarda (security definer + RLS) denetlenir; burada yalnız çağrılır.
 */
import {
  dealerErrorKey,
  DEFAULT_VISIT_SETTINGS,
  type DealerErrorKey,
  type VisitSettings,
} from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;
export type DealerResult<T = object> = ({ ok: true } & T) | { ok: false; error: DealerErrorKey };

async function run<T extends object>(fn: () => Promise<DealerResult<T>>): Promise<DealerResult<T>> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: dealerErrorKey(e as { message?: string }) };
  }
}
const fail = (error: { message?: string } | null) => ({ ok: false as const, error: dealerErrorKey(error) });

export function applyForDealer(
  client: Client,
  input: { name: string; phone: string; city: string; district: string; kind?: DealerKind },
) {
  return run<{ dealerId: string }>(async () => {
    const { data, error } = await client.rpc('apply_for_dealer_kind', {
      p_name: input.name,
      p_phone: input.phone,
      p_city: input.city,
      p_district: input.district,
      p_kind: input.kind ?? 'dealer',
    });
    return error || !data ? fail(error) : { ok: true, dealerId: data };
  });
}

/** Bayi / ziraat danışmanı: özellikler aynı, yalnız yazılar farklı (Ramazan, 2026-12-13). */
export type DealerKind = 'dealer' | 'consultant';

export type DealerInfo = { name: string; phone: string | null; city: string | null; district: string | null };

export async function getDealerInfo(client: Client, dealerId: string): Promise<DealerInfo | null> {
  const { data } = await client
    .from('dealers')
    .select('name, phone, city, district')
    .eq('id', dealerId)
    .maybeSingle();
  return data;
}

/** Bayi bilgilerini yalnız sahip değiştirebilir (RLS); değilse 0 satır → not_owner. */
export function updateDealerInfo(client: Client, dealerId: string, info: DealerInfo) {
  return run(async () => {
    const { data, error } = await client
      .from('dealers')
      .update({ name: info.name.trim(), phone: info.phone, city: info.city, district: info.district })
      .eq('id', dealerId)
      .select('id');
    if (error) return fail(error);
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_owner' };
  });
}

export type DealerMember = {
  userId: string;
  fullName: string | null;
  memberNo: string | null;
  role: 'owner' | 'employee';
};

/** Bayinin aktif üyeleri: önce sahip, sonra çalışanlar (ada göre). */
export async function listDealerMembers(client: Client, dealerId: string): Promise<DealerMember[]> {
  const { data, error } = await client
    .from('dealer_members')
    .select('user_id, role, profiles!dealer_members_user_id_fkey(full_name, member_no)')
    .eq('dealer_id', dealerId)
    .eq('is_active', true);
  if (error) throw error;
  return (data ?? [])
    .map((m) => ({
      userId: m.user_id,
      fullName: m.profiles?.full_name ?? null,
      memberNo: m.profiles?.member_no ?? null,
      role: m.role as DealerMember['role'],
    }))
    .sort((a, b) =>
      a.role !== b.role
        ? a.role === 'owner'
          ? -1
          : 1
        : (a.fullName ?? '').localeCompare(b.fullName ?? '', 'tr'),
    );
}

export function addDealerEmployee(client: Client, dealerId: string, memberNo: string) {
  return run<{ fullName: string | null; memberNo: string }>(async () => {
    const { data, error } = await client.rpc('add_dealer_employee', {
      p_dealer_id: dealerId,
      p_member_no: memberNo,
    });
    if (error || !data) return fail(error);
    const r = data as { full_name: string | null; member_no: string };
    return { ok: true, fullName: r.full_name, memberNo: r.member_no };
  });
}

export function removeDealerEmployee(client: Client, dealerId: string, userId: string) {
  return run(async () => {
    const { error } = await client.rpc('remove_dealer_employee', {
      p_dealer_id: dealerId,
      p_user_id: userId,
    });
    return error ? fail(error) : { ok: true };
  });
}

/** Kullanıcı sistem yöneticisi mi (RLS: yalnız yönetici kendi satırını görür). */
export async function isPlatformAdmin(client: Client, userId: string): Promise<boolean> {
  const { data } = await client.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle();
  return !!data;
}

export type DealerApplication = {
  dealerId: string;
  name: string;
  phone: string | null;
  city: string | null;
  district: string | null;
  createdAt: string;
  applicantName: string | null;
  applicantMemberNo: string | null;
};

/** Yönetici: bekleyen başvurular, eskiden yeniye. */
export async function listPendingApplications(client: Client): Promise<DealerApplication[]> {
  const { data, error } = await client
    .from('dealers')
    .select(
      'id, name, phone, city, district, created_at, profiles!dealers_created_by_fkey(full_name, member_no)',
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((d) => ({
    dealerId: d.id,
    name: d.name,
    phone: d.phone,
    city: d.city,
    district: d.district,
    createdAt: d.created_at,
    applicantName: d.profiles?.full_name ?? null,
    applicantMemberNo: d.profiles?.member_no ?? null,
  }));
}

export function reviewDealerApplication(client: Client, dealerId: string, approve: boolean) {
  return run(async () => {
    const { error } = await client.rpc('review_dealer_application', {
      p_dealer_id: dealerId,
      p_approve: approve,
    });
    return error ? fail(error) : { ok: true };
  });
}

export type DealerDashboard = {
  farmers: number;
  linkedFarmers: number;
  fields: number;
  plansToday: number;
  plansMonth: number;
  drafts: number;
  sentToday: number;
  neverVisited: number;
  staleFields: number;
};

/** Bayi ana sayfası özeti (RLS: yalnız kendi bayisi; KARARLAR 55). */
export async function getDealerDashboard(
  client: Client,
  dealerId: string,
  staleDays = 7,
): Promise<DealerDashboard> {
  const { data, error } = await client.rpc('dealer_dashboard', {
    p_dealer_id: dealerId,
    p_stale_days: staleDays,
  });
  if (error) throw error;
  const j = (data ?? {}) as Record<string, number | undefined>;
  const n = (k: string) => Number(j[k] ?? 0);
  return {
    farmers: n('farmers'),
    linkedFarmers: n('linked_farmers'),
    fields: n('fields'),
    plansToday: n('plans_today'),
    plansMonth: n('plans_month'),
    drafts: n('drafts'),
    sentToday: n('sent_today'),
    neverVisited: n('never_visited'),
    staleFields: n('stale_fields'),
  };
}

/** Harita renkleri (gün sınırları + renkler). Bayi üyeleri okur; yalnız sahip değiştirir (RLS). */
export async function getVisitSettings(client: Client, dealerId: string): Promise<VisitSettings> {
  const { data } = await client
    .from('dealers')
    .select(
      'visit_recent_days, visit_warn_days, visit_color_recent, visit_color_warn, visit_color_long, visit_color_never',
    )
    .eq('id', dealerId)
    .maybeSingle();
  if (!data) return DEFAULT_VISIT_SETTINGS;
  return {
    recentDays: data.visit_recent_days,
    warnDays: data.visit_warn_days,
    colors: {
      recent: data.visit_color_recent,
      warn: data.visit_color_warn,
      long: data.visit_color_long,
      never: data.visit_color_never,
    },
  };
}

export function updateVisitSettings(client: Client, dealerId: string, v: VisitSettings) {
  return run(async () => {
    const { data, error } = await client
      .from('dealers')
      .update({
        visit_recent_days: v.recentDays,
        visit_warn_days: v.warnDays,
        visit_color_recent: v.colors.recent,
        visit_color_warn: v.colors.warn,
        visit_color_long: v.colors.long,
        visit_color_never: v.colors.never,
      })
      .eq('id', dealerId)
      .select('id');
    if (error) return fail(error);
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_owner' };
  });
}
