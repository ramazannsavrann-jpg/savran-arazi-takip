/**
 * Yönetici paneli (Faz 14, web): bayiler, üye no arama, merkezi katalog, erişim kayıtları.
 * Yetki sunucuda (RLS): yönetici olmayan bu fonksiyonlarla başka bayinin/kişinin verisini göremez.
 * Yönetici bütün çiftçileri yalnız okur; planlar ve ziyaretler yöneticiye kapalıdır (KARARLAR 43). Yönetici değişiklikleri
 * veritabanı tetikleyicisiyle admin_audit_log'a yazılır.
 */
import { type DealerRole, farmerSearch, parseMemberNoInput, trFold } from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from './database.types';
import type { Product, ProductInput, ProductResult } from './products';

type Client = SupabaseClient<Database>;

export type DealerStatus = 'pending' | 'active' | 'suspended' | 'rejected';

export type AdminDealer = {
  dealerId: string;
  name: string;
  phone: string | null;
  city: string | null;
  district: string | null;
  country: string;
  status: DealerStatus;
  createdAt: string;
  ownerName: string | null;
  ownerMemberNo: string | null;
  /** Aktif üye sayısı (sahip + çalışanlar). */
  memberCount: number;
  /** Bayinin kayıtlı çiftçi sayısı. */
  farmerCount: number;
};

type MemberRow = {
  role: string;
  is_active: boolean;
  profiles: { full_name: string | null; member_no: string } | null;
};

/** Yönetici: tüm bayiler (başvurular dahil), yeniden eskiye. */
export async function listAllDealers(client: Client): Promise<AdminDealer[]> {
  const { data, error } = await client
    .from('dealers')
    .select(
      'id, name, phone, city, district, country, status, created_at, farmers(count), dealer_members(role, is_active, profiles!dealer_members_user_id_fkey(full_name, member_no))',
    )
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []).map((d) => {
    const members = (d.dealer_members ?? []) as MemberRow[];
    const owner = members.find((m) => m.role === 'owner' && m.is_active);
    return {
      dealerId: d.id,
      name: d.name,
      phone: d.phone,
      city: d.city,
      district: d.district,
      country: d.country,
      status: d.status as DealerStatus,
      createdAt: d.created_at,
      ownerName: owner?.profiles?.full_name ?? null,
      ownerMemberNo: owner?.profiles?.member_no ?? null,
      memberCount: members.filter((m) => m.is_active).length,
      farmerCount: (d.farmers as unknown as { count: number }[] | null)?.[0]?.count ?? 0,
    };
  });
}

export type AdminResult = { ok: true } | { ok: false; error: 'not_allowed' | 'network' | 'unknown' };

function failKey(error: { message?: string; code?: string } | null) {
  if (!error) return 'unknown' as const;
  if (error.code === '42501') return 'not_allowed' as const;
  if (/network|failed to fetch|fetch failed/i.test(error.message ?? '')) return 'network' as const;
  return 'unknown' as const;
}

/**
 * Yönetici: onaylı bayiyi askıya alır ya da askıdakini yeniden etkinleştirir.
 * Askıdaki bayi verisini görür ama yazamaz. Yalnız active ↔ suspended geçişi; başvurular ayrı akışta.
 */
export async function setDealerSuspended(
  client: Client,
  dealerId: string,
  suspended: boolean,
): Promise<AdminResult> {
  try {
    const { data, error } = await client
      .from('dealers')
      .update({ status: suspended ? 'suspended' : 'active' })
      .eq('id', dealerId)
      .eq('status', suspended ? 'active' : 'suspended')
      .select('id');
    if (error) return { ok: false, error: failKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  } catch (e) {
    return { ok: false, error: failKey(e as { message?: string }) };
  }
}

export type MemberLookup = {
  userId: string;
  fullName: string | null;
  memberNo: string;
  createdAt: string;
  memberships: { dealerName: string; role: DealerRole; isActive: boolean }[];
  isAdmin: boolean;
};

/**
 * Yönetici: üye numarasıyla kişi bulur ("ST000012", "st12", "12" kabul). Yoksa null.
 * Yönetici olmayan kullanıcı yalnız kendini ve aynı bayideki kişileri görebilir (RLS).
 */
export async function findMemberByNo(client: Client, input: string): Promise<MemberLookup | null> {
  const memberNo = parseMemberNoInput(input);
  if (!memberNo) return null;
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, member_no, created_at')
    .eq('member_no', memberNo)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [members, admins] = await Promise.all([
    client.from('dealer_members').select('role, is_active, dealers(name)').eq('user_id', data.id),
    client.from('platform_admins').select('user_id').eq('user_id', data.id),
  ]);
  if (members.error) throw members.error;
  return {
    userId: data.id,
    fullName: data.full_name,
    memberNo: data.member_no,
    createdAt: data.created_at,
    memberships: (members.data ?? []).map((m) => ({
      dealerName: (m.dealers as { name: string } | null)?.name ?? '—',
      role: m.role as DealerRole,
      isActive: m.is_active,
    })),
    isAdmin: (admins.data ?? []).length > 0,
  };
}

export type AdminUser = {
  userId: string;
  /** Giriş yaptığı e-posta. */
  email: string | null;
  fullName: string | null;
  memberNo: string | null;
  createdAt: string;
  /** Son giriş ya da oturum yenilemesi (yaklaşık). */
  lastUsedAt: string | null;
  /** Telefonu bildirime kayıtlı mı. */
  pushEnabled: boolean;
  isAdmin: boolean;
  ownerOf: string[];
  employeeOf: string[];
  farmerOf: string[];
};

export const ADMIN_USER_LIMIT = 500;

/** Yönetici: hesap açan herkes, en yeni önce (KARARLAR 81; yalnız okuma). Yönetici olmayana sunucu hata verir. */
export async function listAllUsers(client: Client): Promise<AdminUser[]> {
  const { data, error } = await client.rpc('admin_users');
  if (error) throw error;
  return (data ?? []).map((u) => ({
    userId: u.user_id,
    email: (u.email as string | null) ?? null,
    fullName: (u.full_name as string | null) ?? null,
    memberNo: (u.member_no as string | null) ?? null,
    createdAt: u.created_at,
    lastUsedAt: (u.last_used_at as string | null) ?? null,
    pushEnabled: u.push_enabled,
    isAdmin: u.is_admin,
    ownerOf: u.owner_of,
    employeeOf: u.employee_of,
    farmerOf: u.farmer_of,
  }));
}

const PRODUCT_COLUMNS = 'id, dealer_id, category, display_name, formula, default_unit, is_active';

/** Yönetici: merkezi kataloğa ürün ekler (listenin sonuna). Aynı ad (Türkçe harfe duyarsız) engellenir. */
export async function createCentralProduct(
  client: Client,
  input: ProductInput,
): Promise<ProductResult<{ product: Product }>> {
  try {
    const { data, error } = await client
      .from('products')
      .insert({
        dealer_id: null,
        category: input.category,
        display_name: input.displayName.trim().replace(/\s+/g, ' '),
        formula: input.formula.trim() || null,
        default_unit: input.defaultUnit,
        sort_order: 900,
      })
      .select(PRODUCT_COLUMNS)
      .single();
    if (error || !data) return { ok: false, error: productFail(error) };
    return {
      ok: true,
      product: {
        id: data.id,
        dealerId: null,
        category: data.category as Product['category'],
        displayName: data.display_name,
        formula: data.formula,
        defaultUnit: data.default_unit as Product['defaultUnit'],
        isActive: data.is_active,
        own: false,
        searchText: trFold(`${data.display_name} ${data.formula ?? ''}`) ?? '',
      },
    };
  } catch (e) {
    return { ok: false, error: productFail(e as { message?: string }) };
  }
}

function productFail(error: { message?: string; code?: string } | null) {
  if (error?.code === '23505') return 'duplicate' as const;
  return failKey(error);
}

/** Yönetici: merkezi ürünü düzenler / listeden kaldırır / geri alır. Eski planlar etkilenmez (kopya). */
export async function updateCentralProduct(
  client: Client,
  id: string,
  patch: Partial<ProductInput> & { isActive?: boolean },
): Promise<ProductResult> {
  try {
    const row: Database['public']['Tables']['products']['Update'] = {};
    if (patch.category) row.category = patch.category;
    if (patch.displayName !== undefined) row.display_name = patch.displayName.trim().replace(/\s+/g, ' ');
    if (patch.formula !== undefined) row.formula = patch.formula.trim() || null;
    if (patch.defaultUnit) row.default_unit = patch.defaultUnit;
    if (patch.isActive !== undefined) row.is_active = patch.isActive;
    const { data, error } = await client
      .from('products')
      .update(row)
      .eq('id', id)
      .is('dealer_id', null)
      .select('id');
    if (error) return { ok: false, error: productFail(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  } catch (e) {
    return { ok: false, error: productFail(e as { message?: string }) };
  }
}

export type AuditEntry = {
  id: number;
  adminName: string | null;
  adminMemberNo: string | null;
  action: string;
  targetTable: string;
  targetId: string | null;
  details: Json;
  createdAt: string;
};

export const AUDIT_LIST_LIMIT = 200;

/** Yönetici: erişim kayıtları, en yeni önce. Yönetici olmayan boş liste alır (RLS). */
export async function listAuditLog(client: Client, limit = AUDIT_LIST_LIMIT): Promise<AuditEntry[]> {
  const { data, error } = await client
    .from('admin_audit_log')
    .select('id, action, target_table, target_id, details, created_at, profiles(full_name, member_no)')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    adminName: (r.profiles as { full_name: string | null } | null)?.full_name ?? null,
    adminMemberNo: (r.profiles as { member_no: string } | null)?.member_no ?? null,
    action: r.action,
    targetTable: r.target_table,
    targetId: r.target_id,
    details: r.details,
    createdAt: r.created_at,
  }));
}

export type AdminFarmer = {
  farmerId: string;
  fullName: string;
  phone: string;
  village: string | null;
  district: string | null;
  createdAt: string;
  dealerId: string;
  dealerName: string;
  fieldCount: number;
  /** Çiftçi uygulamaya bağlı mı (bağlantı kodu ile). */
  linked: boolean;
};

export const ADMIN_FARMER_LIMIT = 300;

/**
 * Yönetici: bütün bayilerin çiftçileri (KARARLAR 43; yalnız okuma). Arama: ad (Türkçe karaktersiz) veya
 * telefon; dealerId verilirse yalnız o bayi. Planlar yöneticiye kapalıdır.
 */
export async function listAllFarmers(
  client: Client,
  opts: { query?: string; dealerId?: string } = {},
): Promise<AdminFarmer[]> {
  const search = farmerSearch(opts.query ?? '');
  let q = client
    .from('farmers')
    .select(
      'id, full_name, phone, village, district, created_at, dealer_id, dealers(name), fields(count), farmer_links(user_id)',
    );
  if (opts.dealerId) q = q.eq('dealer_id', opts.dealerId);
  if (search.kind === 'name') q = q.like('search_name', search.pattern);
  if (search.kind === 'phone') q = q.like('phone_key', search.pattern);
  const { data, error } = await q.order('search_name').limit(ADMIN_FARMER_LIMIT);
  if (error) throw error;
  return (data ?? []).map((f) => ({
    farmerId: f.id,
    fullName: f.full_name,
    phone: f.phone,
    village: f.village,
    district: f.district,
    createdAt: f.created_at,
    dealerId: f.dealer_id,
    dealerName: (f.dealers as { name: string } | null)?.name ?? '—',
    fieldCount: (f.fields as unknown as { count: number }[] | null)?.[0]?.count ?? 0,
    linked: ((f.farmer_links as unknown as unknown[] | null) ?? []).length > 0,
  }));
}

// ---------------------------------------------------------------------------
// Sponsorlu katalog (KARARLAR 71): yalnız yönetici. Yetki sunucuda (RLS: private.is_admin()).
// ---------------------------------------------------------------------------

export type AdminSponsor = {
  id: string;
  name: string;
  isActive: boolean;
  /** Gösterileceği ülkeler (ISO, iki harf). */
  countries: string[];
  products: { id: string; name: string; isActive: boolean }[];
};

/** Bütün sponsorlar (açık + kapalı) ve ürünleri. */
export async function listSponsorsAdmin(client: Client): Promise<AdminSponsor[]> {
  const [sp, pr] = await Promise.all([
    client.from('sponsors').select('id, name, is_active, countries').order('sort_order').order('name'),
    client
      .from('products')
      .select('id, display_name, is_active, sponsor_id, sort_order')
      .not('sponsor_id', 'is', null)
      .order('sort_order')
      .order('display_name'),
  ]);
  if (sp.error) throw sp.error;
  if (pr.error) throw pr.error;
  return (sp.data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    isActive: s.is_active,
    countries: s.countries,
    products: (pr.data ?? [])
      .filter((p) => p.sponsor_id === s.id)
      .map((p) => ({ id: p.id, name: p.display_name, isActive: p.is_active })),
  }));
}

export async function createSponsor(client: Client, name: string): Promise<ProductResult> {
  const { error } = await client.from('sponsors').insert({ name: name.trim().replace(/\s+/g, ' ') });
  return error ? { ok: false, error: productFail(error) } : { ok: true };
}

export async function updateSponsor(
  client: Client,
  id: string,
  patch: { name?: string; isActive?: boolean; countries?: string[] },
): Promise<ProductResult> {
  const row: Database['public']['Tables']['sponsors']['Update'] = {};
  if (patch.name !== undefined) row.name = patch.name.trim().replace(/\s+/g, ' ');
  if (patch.isActive !== undefined) row.is_active = patch.isActive;
  if (patch.countries !== undefined) row.countries = patch.countries;
  const { data, error } = await client.from('sponsors').update(row).eq('id', id).select('id');
  if (error) return { ok: false, error: productFail(error) };
  return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
}

/** Sponsor ürünü ekler (merkezi, kategori 'sponsor'). Kaldırmak için updateCentralProduct(isActive: false). */
export async function createSponsorProduct(
  client: Client,
  sponsorId: string,
  name: string,
): Promise<ProductResult> {
  const { error } = await client.from('products').insert({
    dealer_id: null,
    sponsor_id: sponsorId,
    category: 'sponsor',
    display_name: name.trim().replace(/\s+/g, ' '),
    default_unit: 'kg',
    sort_order: 0,
  });
  return error ? { ok: false, error: productFail(error) } : { ok: true };
}
