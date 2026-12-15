/**
 * Yönetici erişim kayıtları (admin_audit_log) için sınıflandırma (Faz 14). Kayıt, veritabanı tetikleyicisinin
 * yazdığı {old, new} satır kopyasını taşır; ekrandaki Türkçe cümle i18n'de, burada yalnız ne olduğu çıkarılır.
 */
export type AuditKind =
  | { kind: 'dealer_approved'; name: string }
  | { kind: 'dealer_rejected'; name: string }
  | { kind: 'dealer_suspended'; name: string }
  | { kind: 'dealer_reactivated'; name: string }
  | { kind: 'dealer_updated'; name: string }
  | { kind: 'product_added'; name: string }
  | { kind: 'product_removed'; name: string }
  | { kind: 'product_restored'; name: string }
  | { kind: 'product_updated'; name: string }
  | { kind: 'sponsor_added'; name: string }
  | { kind: 'sponsor_on'; name: string }
  | { kind: 'sponsor_off'; name: string }
  | { kind: 'sponsor_updated'; name: string }
  | { kind: 'sponsor_removed'; name: string }
  | { kind: 'subscription_added'; plan: string; from: string; to: string }
  | { kind: 'subscription_removed'; plan: string; from: string; to: string }
  | { kind: 'account_deleted'; name: string }
  | { kind: 'subscriptions_on' }
  | { kind: 'subscriptions_off' }
  | { kind: 'other'; action: string; table: string };

type Row = Record<string, unknown> | null | undefined;
const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function classifyAudit(entry: { action: string; targetTable: string; details: unknown }): AuditKind {
  const d = (entry.details ?? {}) as { old?: Row; new?: Row };
  const oldRow = d.old ?? null;
  const newRow = d.new ?? null;
  const name = str(newRow?.display_name ?? newRow?.name ?? oldRow?.display_name ?? oldRow?.name);

  // Hesap silme (KARARLAR 75): kimlik yazılmaz, yalnız hesap türü.
  if (entry.action === 'account_deleted') {
    return { kind: 'account_deleted', name: str((entry.details as { kind?: unknown } | null)?.kind) };
  }
  if (entry.targetTable === 'dealers' && entry.action === 'update') {
    const from = str(oldRow?.status);
    const to = str(newRow?.status);
    if (from !== to) {
      if (to === 'active')
        return { kind: from === 'suspended' ? 'dealer_reactivated' : 'dealer_approved', name };
      if (to === 'rejected') return { kind: 'dealer_rejected', name };
      if (to === 'suspended') return { kind: 'dealer_suspended', name };
    }
    return { kind: 'dealer_updated', name };
  }
  if (entry.targetTable === 'products') {
    if (entry.action === 'insert') return { kind: 'product_added', name };
    if (entry.action === 'update') {
      const was = oldRow?.is_active;
      const is = newRow?.is_active;
      if (was === true && is === false) return { kind: 'product_removed', name };
      if (was === false && is === true) return { kind: 'product_restored', name };
      return { kind: 'product_updated', name };
    }
  }
  if (
    entry.targetTable === 'dealer_subscriptions' &&
    (entry.action === 'insert' || entry.action === 'delete')
  ) {
    const row = newRow ?? oldRow;
    const period = { plan: str(row?.kind), from: str(row?.starts_on), to: str(row?.ends_on) };
    return entry.action === 'insert'
      ? { kind: 'subscription_added', ...period }
      : { kind: 'subscription_removed', ...period };
  }
  // Sponsorlar "sponsors: insert" diye İngilizce görünüyordu (müşteri gözüyle inceleme, 2026-12-15; KARARLAR 74).
  if (entry.targetTable === 'sponsors') {
    if (entry.action === 'insert') return { kind: 'sponsor_added', name };
    if (entry.action === 'delete') return { kind: 'sponsor_removed', name };
    const was = oldRow?.is_active;
    const is = newRow?.is_active;
    if (was === false && is === true) return { kind: 'sponsor_on', name };
    if (was === true && is === false) return { kind: 'sponsor_off', name };
    return { kind: 'sponsor_updated', name };
  }
  if (entry.targetTable === 'app_settings' && entry.action === 'update') {
    const was = oldRow?.subscriptions_enforced;
    const is = newRow?.subscriptions_enforced;
    if (was !== is) return { kind: is === true ? 'subscriptions_on' : 'subscriptions_off' };
  }
  return { kind: 'other', action: entry.action, table: entry.targetTable };
}
