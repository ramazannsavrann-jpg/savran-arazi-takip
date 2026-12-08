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
  | { kind: 'other'; action: string; table: string };

type Row = Record<string, unknown> | null | undefined;
const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function classifyAudit(entry: { action: string; targetTable: string; details: unknown }): AuditKind {
  const d = (entry.details ?? {}) as { old?: Row; new?: Row };
  const oldRow = d.old ?? null;
  const newRow = d.new ?? null;
  const name = str(newRow?.display_name ?? newRow?.name ?? oldRow?.display_name ?? oldRow?.name);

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
  return { kind: 'other', action: entry.action, table: entry.targetTable };
}
