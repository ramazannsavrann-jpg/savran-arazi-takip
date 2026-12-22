/** Hesap silme (KARARLAR 75) — mobil ve web aynı fonksiyonları kullanır. Yetki ve silme sunucuda. */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;
export type AccountKind = 'farmer' | 'employee' | 'owner' | 'admin';
export type AccountDeletionInfo = {
  kind: AccountKind;
  dealerName: string | null;
  /** Sahip silinince bayinin geçeceği ortak. */
  successor: string | null;
  /** Süren mağaza aboneliği var; kişi mağazadan iptal etmeli. */
  storeRenews: boolean;
};
export type DeleteAccountError = 'confirm_name_mismatch' | 'admin_cannot_delete' | 'network' | 'unknown';

export async function getAccountDeletionInfo(client: Client): Promise<AccountDeletionInfo> {
  const { data, error } = await client.rpc('account_deletion_info');
  if (error) throw error;
  const d = data as {
    kind: AccountKind;
    dealer_name: string | null;
    successor?: string | null;
    store_renews?: boolean;
  };
  return {
    kind: d.kind,
    dealerName: d.dealer_name,
    successor: d.successor ?? null,
    storeRenews: d.store_renews ?? false,
  };
}

/** Hesabı kalıcı siler. Bayi sahibi bayi adını yazar (confirmName). Sonra clearLocalSession çağrılmalı. */
export async function deleteMyAccount(
  client: Client,
  confirmName?: string,
): Promise<{ ok: true } | { ok: false; error: DeleteAccountError }> {
  try {
    const { error } = await client.rpc(
      'delete_my_account',
      confirmName ? { p_confirm_name: confirmName } : {},
    );
    if (error) {
      const m = error.message;
      if (m === 'confirm_name_mismatch' || m === 'admin_cannot_delete') return { ok: false, error: m };
      return { ok: false, error: /fetch|network/i.test(m) ? 'network' : 'unknown' };
    }
  } catch {
    return { ok: false, error: 'network' };
  }
  return { ok: true };
}

/** Hesap Apple ile girişe bağlı mı (silinince Apple bağlantısı da kaldırılmalı). */
export function hasAppleSignIn(user: { app_metadata?: { providers?: unknown } } | null | undefined): boolean {
  const p = user?.app_metadata?.providers;
  return Array.isArray(p) && p.includes('apple');
}

/**
 * Hesabı siler ve Apple bağlantısını kaldırır (KARARLAR 111). `code`: silmeden hemen önce Apple'dan alınan tek
 * kullanımlık onay kodu. İşleve ulaşılamazsa hesap yine silinir (Apple kuralı: silme isteği her durumda yerine gelir);
 * o zaman `appleRevoked` false döner ve kişiye elle kaldırma yolu gösterilir.
 */
export async function deleteMyAccountWithApple(
  client: Client,
  code: string,
  confirmName?: string,
): Promise<{ ok: true; appleRevoked: boolean } | { ok: false; error: DeleteAccountError }> {
  try {
    const { data, error } = await client.functions.invoke('hesap-sil', { body: { code, confirmName } });
    const r = data as { ok?: boolean; error?: string; appleRevoked?: boolean } | null;
    if (!error && r?.ok) return { ok: true, appleRevoked: r.appleRevoked === true };
    if (!error && (r?.error === 'confirm_name_mismatch' || r?.error === 'admin_cannot_delete')) {
      return { ok: false, error: r.error };
    }
  } catch {
    // Aşağıda doğrudan silinir.
  }
  const direct = await deleteMyAccount(client, confirmName);
  return direct.ok ? { ok: true, appleRevoked: false } : direct;
}

/**
 * Silmeden sonra cihazdaki oturumu temizler (kullanıcı artık yok; sunucuya çıkış isteği gitmez). Ayrı tutulur:
 * oturum kapanınca ekranlar giriş sayfasına yönleniyor, kişi "Hesabınız silindi" yazısını göremiyordu.
 */
export async function clearLocalSession(client: Client): Promise<void> {
  await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
}
