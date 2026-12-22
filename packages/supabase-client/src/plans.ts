/**
 * Gübreleme planlaması — mobil ve web aynı fonksiyonları kullanır.
 * Yetki sunucuda: RLS + sürüm kilidi trigger'ları + save_plan_draft / list_plans (security invoker).
 * Yalnız dekar başına miktar vardır; toplam hesaplanmaz.
 */
import {
  planErrorKey,
  productLabel,
  stagesPayload,
  toUnit,
  type AmountUnit,
  type DraftStage,
  type PlanErrorKey,
} from '@savran/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;
export type PlanResult<T = object> = ({ ok: true } & T) | { ok: false; error: PlanErrorKey };

async function run<T extends object>(fn: () => Promise<PlanResult<T>>): Promise<PlanResult<T>> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: planErrorKey(e as { message?: string }) };
  }
}

// ---------------------------------------------------------------------------
// Liste
// ---------------------------------------------------------------------------

export type PlanListItem = {
  planId: string;
  dealerId: string;
  dealerName: string | null;
  /** Kayıtsız çiftçi planında null (çiftçi/arazi kaydı yok); farmerName isteğe bağlı isim. */
  farmerId: string | null;
  farmerName: string | null;
  fieldId: string | null;
  fieldName: string | null;
  crop: string | null;
  authorName: string | null;
  cancelledAt: string | null;
  cancelledByName: string | null;
  versionId: string;
  versionNo: number;
  lockedAt: string | null;
  sentAt: string | null;
  whatsappSharedAt: string | null;
  /** Listede gösterilen zaman: son sürüm (bayi), gönderim (çiftçi) veya iptal zamanı. */
  activityAt: string;
};

export const PLAN_LIST_LIMIT = 200;

/**
 * Bayi Planlar ekranı (day: "YYYY-MM-DD", İstanbul günü) veya çiftçi adıyla arama (query; tarih yok sayılır).
 * cancelled: yalnız İptal Edilenler. asFarmer: çiftçinin Planlarım listesi (yalnız gönderilmiş sürümler).
 */
export async function listPlans(
  client: Client,
  opts: {
    dealerId?: string;
    day?: string | null;
    /** Tarih aralığının son günü (dahil); verilmezse yalnız `day`. */
    dayTo?: string | null;
    query?: string;
    cancelled?: boolean;
    asFarmer?: boolean;
    fieldId?: string;
  },
): Promise<PlanListItem[]> {
  const args: Database['public']['Functions']['list_plans']['Args'] = {
    p_cancelled: opts.cancelled ?? false,
    p_as_farmer: opts.asFarmer ?? false,
    p_limit: PLAN_LIST_LIMIT,
  };
  if (opts.dealerId) args.p_dealer_id = opts.dealerId;
  if (opts.day) args.p_day = opts.day;
  if (opts.day && opts.dayTo && opts.dayTo !== opts.day) args.p_day_to = opts.dayTo;
  if (opts.query?.trim()) args.p_query = opts.query.trim();
  if (opts.fieldId) args.p_field_id = opts.fieldId;
  const { data, error } = await client.rpc('list_plans', args);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    planId: r.plan_id,
    dealerId: r.dealer_id,
    dealerName: r.dealer_name,
    farmerId: r.farmer_id,
    farmerName: r.farmer_name,
    fieldId: r.field_id,
    fieldName: r.field_name,
    crop: r.crop,
    authorName: r.author_name,
    cancelledAt: r.cancelled_at,
    cancelledByName: r.cancelled_by_name,
    versionId: r.version_id,
    versionNo: r.version_no,
    lockedAt: r.locked_at,
    sentAt: r.sent_at,
    whatsappSharedAt: r.whatsapp_shared_at,
    activityAt: r.activity_at,
  }));
}

// ---------------------------------------------------------------------------
// Detay
// ---------------------------------------------------------------------------

export type PlanItem = {
  id: string;
  productId: string | null;
  productName: string;
  productFormula: string | null;
  brand: string | null;
  dose: number;
  unit: AmountUnit;
};
export type PlanStage = { id: string; stageNo: number; items: PlanItem[] };
export type PlanVersion = {
  id: string;
  versionNo: number;
  note: string | null;
  lockedAt: string | null;
  sentAt: string | null;
  whatsappSharedAt: string | null;
  createdAt: string;
  authorName: string | null;
};
export type PlanDetail = {
  id: string;
  dealerId: string;
  dealerName: string | null;
  /** Kayıtsız çiftçi planında null; farmerName isteğe bağlı isim (guest_name). */
  farmerId: string | null;
  farmerName: string | null;
  fieldId: string | null;
  fieldName: string | null;
  areaDecare: number | null;
  crop: string | null;
  status: 'active' | 'cancelled';
  cancelledAt: string | null;
  /** Görülebilen sürümler, en yenisi önce (çiftçi yalnız gönderilmişleri görür — RLS). */
  versions: PlanVersion[];
  /** Gösterilen sürüm (istenen ya da en yenisi) ve içeriği. */
  version: PlanVersion;
  stages: PlanStage[];
};

/** Planı ve bir sürümünü (versionNo verilmezse görülebilen en yeni sürüm) getirir. Yoksa null. */
export async function getPlanDetail(
  client: Client,
  planId: string,
  versionNo?: number,
): Promise<PlanDetail | null> {
  const [plan, versions] = await Promise.all([
    client
      .from('fertilization_plans')
      .select(
        'id, dealer_id, farmer_id, field_id, crop, guest_name, status, cancelled_at, fields(name, area_decare, farmers(full_name, dealers(name)))',
      )
      .eq('id', planId)
      .maybeSingle(),
    client
      .from('plan_versions')
      .select(
        'id, version_no, note, locked_at, sent_at, whatsapp_shared_at, created_at, profiles!plan_versions_created_by_fkey(full_name)',
      )
      .eq('plan_id', planId)
      .order('version_no', { ascending: false }),
  ]);
  if (plan.error) throw plan.error;
  if (versions.error) throw versions.error;
  const p = plan.data;
  if (!p || !versions.data?.length) return null;

  const list: PlanVersion[] = versions.data.map((v) => ({
    id: v.id,
    versionNo: v.version_no,
    note: v.note,
    lockedAt: v.locked_at,
    sentAt: v.sent_at,
    whatsappSharedAt: v.whatsapp_shared_at,
    createdAt: v.created_at,
    authorName: v.profiles?.full_name ?? null,
  }));
  const version = (versionNo && list.find((v) => v.versionNo === versionNo)) || list[0]!;
  // Kayıtsız planda arazi yok: bayi adı doğrudan bayiden (WhatsApp metninin sonu için).
  const guestDealer =
    p.farmer_id === null
      ? ((await client.from('dealers').select('name').eq('id', p.dealer_id).maybeSingle()).data?.name ?? null)
      : null;

  const { data: stageRows, error } = await client
    .from('plan_stages')
    .select(
      'id, stage_no, plan_items(id, position, product_id, product_name, product_formula, brand, dose_per_decare, unit)',
    )
    .eq('version_id', version.id)
    .order('stage_no');
  if (error) throw error;

  return {
    id: p.id,
    dealerId: p.dealer_id,
    dealerName: p.fields?.farmers?.dealers?.name ?? guestDealer,
    farmerId: p.farmer_id,
    farmerName: p.fields?.farmers?.full_name ?? p.guest_name ?? null,
    fieldId: p.field_id,
    fieldName: p.fields?.name ?? null,
    areaDecare: p.fields?.area_decare == null ? null : Number(p.fields.area_decare),
    crop: p.crop,
    status: p.status as 'active' | 'cancelled',
    cancelledAt: p.cancelled_at,
    versions: list,
    version,
    stages: (stageRows ?? []).map((s) => ({
      id: s.id,
      stageNo: s.stage_no,
      items: [...(s.plan_items ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((i) => ({
          id: i.id,
          productId: i.product_id,
          productName: productLabel(i.product_name),
          productFormula: i.product_formula,
          brand: i.brand,
          dose: Number(i.dose_per_decare),
          unit: toUnit(i.unit),
        })),
    })),
  };
}

/** Düzenleme ekranı için: gösterilen sürümün içeriği taslak biçiminde. */
export function toDraftStages(detail: Pick<PlanDetail, 'stages'>): DraftStage[] {
  return detail.stages.map((s) => ({
    items: s.items
      .filter((i) => i.productId !== null)
      .map((i) => ({
        productId: i.productId!,
        productName: i.productName,
        dose: i.dose,
        unit: i.unit,
        brand: i.brand,
      })),
  }));
}

// ---------------------------------------------------------------------------
// Yazma
// ---------------------------------------------------------------------------

/**
 * Planı taslak olarak kaydeder. Yeni plan: fieldId; düzenleme: planId + baseVersionNo (ekranın açıldığı
 * sürüm). Gönderilmiş sürüm düzenlenirse sunucu yeni sürüm açar.
 */
export function savePlanDraft(
  client: Client,
  input: {
    dealerId: string;
    fieldId?: string | null;
    planId?: string | null;
    baseVersionNo?: number | null;
    /** Yeni planın işlem numarası: aynı numarayla ikinci kayıt yeni plan açmaz. */
    requestId?: string;
    note: string;
    stages: DraftStage[];
  },
) {
  return run<{ planId: string; versionId: string; versionNo: number }>(async () => {
    const args = {
      p_dealer_id: input.dealerId,
      p_field_id: input.fieldId ?? null,
      p_plan_id: input.planId ?? null,
      p_base_version_no: input.baseVersionNo ?? null,
      p_note: input.note,
      p_stages: stagesPayload(input.stages),
      p_request_id: input.requestId ?? null,
    } as unknown as Database['public']['Functions']['save_plan_draft']['Args'];
    const { data, error } = await client.rpc('save_plan_draft', args);
    if (error || !data) return { ok: false, error: planErrorKey(error) };
    const r = data as { plan_id: string; version_id: string; version_no: number };
    return { ok: true, planId: r.plan_id, versionId: r.version_id, versionNo: r.version_no };
  });
}

/**
 * Kayıtsız çiftçi planını kaydeder (Ramazan, 2026-12-13). Yeni: planId boş; düzenleme: planId + baseVersionNo.
 * İsim ve ekili ürün isteğe bağlı. Plan uygulamaya gönderilemez, yalnız WhatsApp ile paylaşılır.
 */
export function saveGuestPlanDraft(
  client: Client,
  input: {
    dealerId: string;
    planId?: string;
    baseVersionNo?: number;
    requestId?: string;
    guestName: string;
    crop: string;
    note: string;
    stages: DraftStage[];
  },
) {
  return run<{ planId: string; versionId: string; versionNo: number }>(async () => {
    const args = {
      p_dealer_id: input.dealerId,
      p_plan_id: input.planId ?? null,
      p_base_version_no: input.baseVersionNo ?? null,
      p_guest_name: input.guestName,
      p_crop: input.crop,
      p_note: input.note,
      p_stages: stagesPayload(input.stages),
      p_request_id: input.requestId ?? null,
    } as unknown as Database['public']['Functions']['save_guest_plan_draft']['Args'];
    const { data, error } = await client.rpc('save_guest_plan_draft', args);
    if (error || !data) return { ok: false, error: planErrorKey(error) };
    const r = data as { plan_id: string; version_id: string; version_no: number };
    return { ok: true, planId: r.plan_id, versionId: r.version_id, versionNo: r.version_no };
  });
}

type ShareInput = { dealerId: string; planId: string; versionId: string };

function recordShare(client: Client, input: ShareInput, channel: 'app' | 'whatsapp') {
  return run(async () => {
    const { error } = await client.from('plan_shares').insert({
      dealer_id: input.dealerId,
      plan_id: input.planId,
      version_id: input.versionId,
      channel,
    });
    return error ? { ok: false, error: planErrorKey(error) } : { ok: true };
  });
}

/** Çiftçiye (uygulamaya) gönder: sürüm kilitlenir, çiftçi Planlarım'da görür. */
export function sendPlanToFarmer(client: Client, input: ShareInput) {
  return recordShare(client, input, 'app');
}

/**
 * "WhatsApp ile Paylaş" kaydı: sürüm kilitlenir, "WhatsApp'ta paylaşıldı" olur (ilk paylaşım zamanı).
 * Mesajın gerçekten gönderildiği doğrulanamaz; kayıt butona basıldığını gösterir. Yeniden paylaşılabilir.
 */
export function recordWhatsAppShare(client: Client, input: ShareInput) {
  return recordShare(client, input, 'whatsapp');
}

/** Planı iptal et (geri alınamaz; plan silinmez, İptal Edilenler'e geçer). */
export function cancelPlan(client: Client, planId: string) {
  return run(async () => {
    const { data, error } = await client
      .from('fertilization_plans')
      .update({ status: 'cancelled' })
      .eq('id', planId)
      .eq('status', 'active')
      .select('id');
    if (error) return { ok: false, error: planErrorKey(error) };
    return data.length === 1 ? { ok: true } : { ok: false, error: 'not_allowed' };
  });
}
