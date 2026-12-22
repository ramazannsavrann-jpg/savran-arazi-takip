// Mağaza aboneliğini doğrulama (KARARLAR 90). Telefondan ya da bildirimden gelen bilgiye GÜVENİLMEZ: yalnız abonelik
// kimliği alınır, durum her zaman Apple / Google sunucusundan sorulur. Bu yüzden sahte istek ya da sahte bildirim
// en fazla fazladan bir sorguya yol açar.

export type Store = 'apple' | 'google';
export type StoreKind = 'monthly' | 'halfyear' | 'yearly';

/** Ürün kimlikleri iki mağazada aynı (packages/shared/src/store-products.ts ile eş; test denetler). */
export const PRODUCTS: Record<string, StoreKind> = {
  'com.aisaasavran.arazitakip.aylik': 'monthly',
  'com.aisaasavran.arazitakip.altiaylik': 'halfyear',
  'com.aisaasavran.arazitakip.yillik': 'yearly',
};
const MONTHS: Record<StoreKind, number> = { monthly: 1, halfyear: 6, yearly: 12 };

export const BUNDLE_ID = 'com.aisaasavran.arazitakip';

export type StoreState = {
  store: Store;
  originalId: string;
  transactionId: string;
  productId: string;
  kind: StoreKind;
  startsAt: number;
  expiresAt: number;
  autoRenew: boolean;
  revoked: boolean;
  sandbox: boolean;
  /** Satın alırken yazılan bayi kimliği (Apple appAccountToken / Google obfuscatedAccountId). */
  dealerHint: string | null;
  needsAcknowledge: boolean;
};

export class StoreError extends Error {
  constructor(
    readonly code: 'not_configured' | 'not_found' | 'not_active' | 'store_unavailable',
    detail = '',
  ) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

export type AppleConfig = { issuerId: string; keyId: string; privateKey: string };
export type GoogleConfig = { clientEmail: string; privateKey: string };
type Fetch = typeof fetch;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const asUuid = (v: unknown) => (typeof v === 'string' && UUID.test(v) ? v.toLowerCase() : null);

const enc = new TextEncoder();
function b64url(data: Uint8Array | string): string {
  const bytes = typeof data === 'string' ? enc.encode(data) : data;
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64(text: string): string {
  const raw = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0)));
}
/** JWS'in içi. İmza denetlenmez: yalnız TLS ile doğrudan mağaza sunucusundan gelen yanıtta ya da kimlik almak için kullanılır. */
export function decodeJws(jws: unknown): Record<string, unknown> {
  const part = typeof jws === 'string' ? jws.split('.')[1] : undefined;
  if (!part) throw new StoreError('store_unavailable', 'jws');
  return JSON.parse(fromB64(part)) as Record<string, unknown>;
}

function pemBytes(pem: string): Uint8Array<ArrayBuffer> {
  const body = pem
    .replace(/\\n/g, '\n')
    .replace(/-----[^-]+-----/g, '')
    .replace(/\s/g, '');
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}
async function signJwt(alg: 'ES256' | 'RS256', header: object, claims: object, pem: string): Promise<string> {
  const params =
    alg === 'ES256'
      ? { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }
      : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('pkcs8', pemBytes(pem), params, false, ['sign']);
  const input = `${b64url(JSON.stringify({ alg, typ: 'JWT', ...header }))}.${b64url(JSON.stringify(claims))}`;
  return `${input}.${b64url(new Uint8Array(await crypto.subtle.sign(params, key, enc.encode(input))))}`;
}

// ---------------------------------------------------------------------------------------------- Apple
const APPLE_HOSTS = ['https://api.storekit.apple.com', 'https://api.storekit-sandbox.apple.com'];

type AppleItem = {
  originalTransactionId?: string;
  status?: number;
  signedTransactionInfo?: string;
  signedRenewalInfo?: string;
};

/** Önce gerçek mağaza, orada yoksa deneme ortamı (TestFlight ve Apple inceleyicisi deneme ortamında satın alır). */
export async function appleState(
  cfg: AppleConfig | null,
  transactionId: string,
  now: number,
  http: Fetch,
): Promise<StoreState> {
  if (!cfg) throw new StoreError('not_configured', 'apple');
  if (!/^\d{1,30}$/.test(transactionId)) throw new StoreError('not_found');
  const iat = Math.floor(now / 1000);
  const jwt = await signJwt(
    'ES256',
    { kid: cfg.keyId },
    { iss: cfg.issuerId, iat, exp: iat + 300, aud: 'appstoreconnect-v1', bid: BUNDLE_ID },
    cfg.privateKey,
  );
  let last = 404;
  for (const host of APPLE_HOSTS) {
    const res = await http(`${host}/inApps/v1/subscriptions/${transactionId}`, {
      headers: { authorization: `Bearer ${jwt}`, accept: 'application/json' },
    });
    if (res.ok) return pickApple((await res.json()) as Record<string, unknown>);
    last = res.status;
    // Yalnız "bu ortamda yok" (404) ve uygulama henüz satışta değilken gelen 401'de diğer ortama bakılır.
    if (res.status !== 404 && res.status !== 401) break;
  }
  throw last === 404 ? new StoreError('not_found') : new StoreError('store_unavailable', `apple ${last}`);
}

function pickApple(body: Record<string, unknown>): StoreState {
  if (body.bundleId !== BUNDLE_ID) throw new StoreError('not_found', 'bundle');
  const items = ((body.data as { lastTransactions?: AppleItem[] }[] | undefined) ?? []).flatMap(
    (g) => g.lastTransactions ?? [],
  );
  const states = items.flatMap((item): StoreState[] => {
    const tx = decodeJws(item.signedTransactionInfo);
    const renewal = item.signedRenewalInfo ? decodeJws(item.signedRenewalInfo) : {};
    const productId = String(tx.productId ?? '');
    const kind = PRODUCTS[productId];
    const expires = Number(tx.expiresDate);
    if (!kind || !Number.isFinite(expires)) return [];
    // 4 = ödeme alınamadı, ek süre (App Store Connect'te açıksa).
    const grace = item.status === 4 ? Number(renewal.gracePeriodExpiresDate) || 0 : 0;
    return [
      {
        store: 'apple',
        originalId: String(tx.originalTransactionId ?? item.originalTransactionId),
        transactionId: String(tx.transactionId),
        productId,
        kind,
        startsAt: Number(tx.purchaseDate) || expires,
        expiresAt: Math.max(expires, grace),
        autoRenew: renewal.autoRenewStatus === 1,
        revoked: item.status === 5 || tx.revocationDate !== undefined,
        sandbox: body.environment !== 'Production',
        dealerHint: asUuid(tx.appAccountToken),
        needsAcknowledge: false,
      },
    ];
  });
  // Birden çok varsa: iade edilmemiş ve en geç biten.
  states.sort((a, b) => Number(a.revoked) - Number(b.revoked) || b.expiresAt - a.expiresAt);
  if (!states[0]) throw new StoreError('not_found', 'product');
  return states[0];
}

// ---------------------------------------------------------------------------------------------- Google
const GOOGLE_API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${BUNDLE_ID}/purchases`;

export async function googleToken(cfg: GoogleConfig, now: number, http: Fetch): Promise<string> {
  const iat = Math.floor(now / 1000);
  const aud = 'https://oauth2.googleapis.com/token';
  const assertion = await signJwt(
    'RS256',
    {},
    {
      iss: cfg.clientEmail,
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud,
      iat,
      exp: iat + 600,
    },
    cfg.privateKey,
  );
  const res = await http(aud, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!res.ok) throw new StoreError('store_unavailable', `google token ${res.status}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

type GooglePurchase = {
  subscriptionState?: string;
  startTime?: string;
  acknowledgementState?: string;
  testPurchase?: object;
  externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string };
  lineItems?: {
    productId?: string;
    expiryTime?: string;
    latestSuccessfulOrderId?: string;
    autoRenewingPlan?: { autoRenewEnabled?: boolean };
  }[];
};

function monthsBefore(ms: number, months: number): number {
  const d = new Date(ms);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - months);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.getTime();
}

export async function googleState(
  cfg: GoogleConfig | null,
  purchaseToken: string,
  now: number,
  http: Fetch,
): Promise<StoreState> {
  if (!cfg) throw new StoreError('not_configured', 'google');
  if (!/^[\w.~-]{10,2000}$/.test(purchaseToken)) throw new StoreError('not_found');
  const token = await googleToken(cfg, now, http);
  const auth = { authorization: `Bearer ${token}` };
  const res = await http(`${GOOGLE_API}/subscriptionsv2/tokens/${purchaseToken}`, { headers: auth });
  if (res.status === 400 || res.status === 404 || res.status === 410) throw new StoreError('not_found');
  if (!res.ok) throw new StoreError('store_unavailable', `google ${res.status}`);
  const p = (await res.json()) as GooglePurchase;
  const item = (p.lineItems ?? []).find((l) => PRODUCTS[l.productId ?? '']);
  // Ödemesi bekleyen satın alma (ör. nakit ödeme): henüz abonelik yok, ödenince bildirim gelir.
  if (/PENDING/.test(p.subscriptionState ?? '')) throw new StoreError('not_active');
  if (!item?.expiryTime || !item.latestSuccessfulOrderId) throw new StoreError('not_found', 'product');
  const kind = PRODUCTS[item.productId!]!;
  const expiresAt = Date.parse(item.expiryTime);
  return {
    store: 'google',
    originalId: purchaseToken,
    transactionId: item.latestSuccessfulOrderId,
    productId: item.productId!,
    kind,
    // startTime ilk satın alma günüdür; yenilenen dönemin başı bitişten geriye hesaplanır.
    startsAt: Math.max(Date.parse(p.startTime ?? '') || 0, monthsBefore(expiresAt, MONTHS[kind])),
    expiresAt,
    autoRenew: item.autoRenewingPlan?.autoRenewEnabled === true,
    revoked: false,
    sandbox: p.testPurchase !== undefined,
    dealerHint: asUuid(p.externalAccountIdentifiers?.obfuscatedExternalAccountId),
    needsAcknowledge: p.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING',
  };
}

/** Google, 3 gün içinde onaylanmayan satın almayı iade eder; bayiye işlendikten sonra onaylanır. */
export async function acknowledgeGoogle(
  cfg: GoogleConfig,
  s: StoreState,
  now: number,
  http: Fetch,
): Promise<boolean> {
  const token = await googleToken(cfg, now, http);
  const res = await http(`${GOOGLE_API}/subscriptions/${s.productId}/tokens/${s.originalId}:acknowledge`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: '{}',
  });
  return res.ok;
}

// ---------------------------------------------------------------------------------------------- Bildirimler
/** Apple App Store Server Notifications V2 gövdesinden yalnız abonelik kimliği. */
export function appleNotificationId(body: unknown): string | null {
  try {
    const data = decodeJws((body as { signedPayload?: string }).signedPayload).data as
      { signedTransactionInfo?: string } | undefined;
    if (!data?.signedTransactionInfo) return null;
    const id = decodeJws(data.signedTransactionInfo).originalTransactionId;
    return typeof id === 'string' ? id : null;
  } catch {
    return null;
  }
}

/** Google Pub/Sub iletisinden yalnız satın alma jetonu. voided: para iadesi / iptal edilen ödeme. */
export function googleNotificationId(body: unknown): { token: string; voided: boolean } | null {
  try {
    const n = JSON.parse(fromB64((body as { message: { data: string } }).message.data)) as {
      packageName?: string;
      subscriptionNotification?: { purchaseToken?: string };
      voidedPurchaseNotification?: { purchaseToken?: string };
    };
    if (n.packageName !== BUNDLE_ID) return null;
    const token = n.subscriptionNotification?.purchaseToken ?? n.voidedPurchaseNotification?.purchaseToken;
    return token ? { token, voided: !!n.voidedPurchaseNotification } : null;
  } catch {
    return null;
  }
}
