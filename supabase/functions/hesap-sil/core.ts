// Apple ile girişte hesap silinince bağlantının kaldırılması (KARARLAR 111; Apple TN3194). Jeton saklanmaz: silmeden
// hemen önce alınan tek kullanımlık kod burada jetona çevrilir, hesap silinince o jeton iptal edilir.
import { signJwt } from '../_shared/jwt.ts';

const APPLE = 'https://appleid.apple.com';
export const CLIENT_ID = 'com.aisaasavran.arazitakip';
export type AppleSignInConfig = { teamId: string; keyId: string; privateKey: string };
type Fetch = typeof fetch;

/**
 * Kişinin kendi oturumuyla çalışan istemcinin başlığı. Adı büyük harfle "Authorization" olmalı: supabase-js kendi
 * başlığını bu adla ekler; küçük harfle yazılınca ikisi birleşip geçersiz oluyordu (TestFlight denemesi, 2026-12-23).
 */
export const userHeaders = (authorization: string) => ({ Authorization: authorization });

type Identity = { provider?: string; id?: string; identity_data?: Record<string, unknown> };
/** Kullanıcının Apple'daki kimliği (sub). */
export function appleSubject(identities: Identity[] | null | undefined): string | null {
  const i = identities?.find((x) => x.provider === 'apple');
  const sub = i?.identity_data?.sub ?? i?.id;
  return typeof sub === 'string' && sub ? sub : null;
}

const clientSecret = (cfg: AppleSignInConfig, now: number) => {
  const iat = Math.floor(now / 1000);
  return signJwt(
    'ES256',
    { kid: cfg.keyId },
    { iss: cfg.teamId, iat, exp: iat + 300, aud: APPLE, sub: CLIENT_ID },
    cfg.privateKey,
  );
};
const form = (fields: Record<string, string>) => ({
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(fields).toString(),
});
function subjectOf(idToken: unknown): string | null {
  const part = typeof idToken === 'string' ? idToken.split('.')[1] : undefined;
  if (!part) return null;
  return (JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))) as { sub?: string }).sub ?? null;
}

/**
 * Kodu Apple'da yenileme jetonuna çevirir. Telefonda başka bir Apple hesabı açıksa (sub farklı) null döner:
 * başkasının bağlantısı kaldırılmaz.
 */
export async function appleRefreshToken(
  cfg: AppleSignInConfig,
  code: string,
  subject: string,
  now: number,
  http: Fetch,
): Promise<string | null> {
  const res = await http(
    `${APPLE}/auth/token`,
    form({
      client_id: CLIENT_ID,
      client_secret: await clientSecret(cfg, now),
      code,
      grant_type: 'authorization_code',
    }),
  );
  if (!res.ok) {
    await res.body?.cancel();
    return null;
  }
  // Kimlik belgesi doğrudan Apple sunucusundan TLS ile geldiği için imzası ayrıca denetlenmez.
  const t = (await res.json()) as { refresh_token?: string; id_token?: string };
  return t.refresh_token && subjectOf(t.id_token) === subject ? t.refresh_token : null;
}

export async function revokeApple(
  cfg: AppleSignInConfig,
  refreshToken: string,
  now: number,
  http: Fetch,
): Promise<boolean> {
  const res = await http(
    `${APPLE}/auth/revoke`,
    form({
      client_id: CLIENT_ID,
      client_secret: await clientSecret(cfg, now),
      token: refreshToken,
      token_type_hint: 'refresh_token',
    }),
  );
  await res.body?.cancel();
  return res.ok;
}
