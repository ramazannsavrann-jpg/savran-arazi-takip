import { generateKeyPairSync, verify } from 'node:crypto';
import { STORE_PLANS } from '../../../packages/shared/src/store-products';
import { describe, expect, it } from 'vitest';
import {
  appleNotificationId,
  appleState,
  googleNotificationId,
  googleState,
  PRODUCTS,
  type StoreError,
} from './core';

const NOW = Date.parse('2027-02-12T09:00:00Z');
const DEALER = 'da000000-0000-4000-8000-00000000000a';
const AYLIK = 'com.aisaasavran.arazitakip.aylik';
const ec = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = (k: typeof ec) => k.privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;
const apple = { issuerId: 'issuer', keyId: 'KEY1', privateKey: pem(ec) };
const google = { clientEmail: 'x@y.iam', privateKey: pem(rsa) };

const jws = (o: object) => `h.${Buffer.from(JSON.stringify(o)).toString('base64url')}.s`;
const res = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
/** Adrese göre yanıt veren sahte mağaza; gelen istekleri kaydeder. */
function http(routes: Record<string, () => Response>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (!key) throw new Error(`beklenmeyen istek ${url}`);
    return routes[key]!();
  }) as unknown as typeof fetch;
  return { f, calls };
}
const tx = (o: object = {}) => ({
  productId: AYLIK,
  transactionId: '20',
  originalTransactionId: '10',
  purchaseDate: NOW,
  expiresDate: NOW + 28 * 864e5,
  appAccountToken: DEALER,
  ...o,
});
const appleBody = (
  items: { status: number; tx: object; renewal?: object }[],
  env = 'Production',
  bundleId = 'com.aisaasavran.arazitakip',
) => ({
  environment: env,
  bundleId,
  data: [
    {
      lastTransactions: items.map((i) => ({
        status: i.status,
        signedTransactionInfo: jws(i.tx),
        signedRenewalInfo: jws(i.renewal ?? { autoRenewStatus: 1 }),
      })),
    },
  ],
});
const code = (p: Promise<unknown>) =>
  p.then(
    () => 'ok',
    (e: StoreError) => e.code,
  );

describe('ürünler', () => {
  it('uygulama ile sunucu aynı paketleri tanır', () =>
    expect(PRODUCTS).toEqual(Object.fromEntries(STORE_PLANS.map((p) => [p.id, p.kind]))));
});

describe('Apple', () => {
  it('süren abonelik; istek geçerli imzayla gider', async () => {
    const h = http({ 'storekit.apple.com': () => res(appleBody([{ status: 1, tx: tx() }])) });
    const s = await appleState(apple, '20', NOW, h.f);
    expect(s).toMatchObject({
      originalId: '10',
      transactionId: '20',
      kind: 'monthly',
      autoRenew: true,
      revoked: false,
      sandbox: false,
      dealerHint: DEALER,
    });
    const [head, body, sig] = (h.calls[0]!.init!.headers as Record<string, string>)
      .authorization!.replace('Bearer ', '')
      .split('.');
    expect(
      verify(
        'sha256',
        Buffer.from(`${head}.${body}`),
        { key: ec.publicKey, dsaEncoding: 'ieee-p1363' },
        Buffer.from(sig!, 'base64url'),
      ),
    ).toBe(true);
    expect(JSON.parse(Buffer.from(body!, 'base64url').toString())).toMatchObject({
      iss: 'issuer',
      aud: 'appstoreconnect-v1',
      bid: 'com.aisaasavran.arazitakip',
    });
  });
  it('gerçek mağazada yoksa deneme ortamına bakar (TestFlight, inceleyici)', async () => {
    const h = http({
      'storekit.apple.com': () => res({}, 404),
      'storekit-sandbox': () => res(appleBody([{ status: 1, tx: tx() }], 'Sandbox')),
    });
    expect((await appleState(apple, '20', NOW, h.f)).sandbox).toBe(true);
  });
  it('mağaza hatasında deneme ortamına geçmez, "yok" demez', async () => {
    const h = http({ 'storekit.apple.com': () => res({}, 500) });
    expect(await code(appleState(apple, '20', NOW, h.f))).toBe('store_unavailable');
    expect(h.calls).toHaveLength(1);
  });
  it('iptal edilen abonelik süre sonuna kadar geçerlidir, yenilenmez', async () => {
    const h = http({
      'storekit.apple.com': () =>
        res(appleBody([{ status: 1, tx: tx(), renewal: { autoRenewStatus: 0 } }])),
    });
    expect(await appleState(apple, '20', NOW, h.f)).toMatchObject({
      autoRenew: false,
      revoked: false,
      transactionId: '20',
    });
  });
  it('iade edilmiş abonelik ve ödeme ek süresi', async () => {
    const revoked = http({
      'storekit.apple.com': () => res(appleBody([{ status: 5, tx: tx({ revocationDate: NOW }) }])),
    });
    expect((await appleState(apple, '20', NOW, revoked.f)).revoked).toBe(true);
    const end = NOW - 1000;
    const grace = http({
      'storekit.apple.com': () =>
        res(
          appleBody([
            {
              status: 4,
              tx: tx({ expiresDate: end }),
              renewal: { gracePeriodExpiresDate: end + 16 * 864e5 },
            },
          ]),
        ),
    });
    expect((await appleState(apple, '20', NOW, grace.f)).expiresAt).toBe(end + 16 * 864e5);
  });
  it('paket değişince geçerli ve en geç biten seçilir', async () => {
    const h = http({
      'storekit.apple.com': () =>
        res(
          appleBody([
            { status: 5, tx: tx({ expiresDate: NOW + 900 * 864e5, revocationDate: NOW }) },
            { status: 1, tx: tx({ productId: 'com.aisaasavran.arazitakip.yillik', transactionId: '30' }) },
          ]),
        ),
    });
    expect(await appleState(apple, '20', NOW, h.f)).toMatchObject({ kind: 'yearly', transactionId: '30' });
  });
  it('başka uygulama, tanınmayan ürün, bozuk kimlik, ayarsız sunucu', async () => {
    const other = http({
      'storekit.apple.com': () => res(appleBody([{ status: 1, tx: tx() }], 'Production', 'com.baska')),
    });
    expect(await code(appleState(apple, '20', NOW, other.f))).toBe('not_found');
    const unknown = http({
      'storekit.apple.com': () => res(appleBody([{ status: 1, tx: tx({ productId: 'x' }) }])),
    });
    expect(await code(appleState(apple, '20', NOW, unknown.f))).toBe('not_found');
    expect(await code(appleState(apple, '../20', NOW, unknown.f))).toBe('not_found');
    expect(await code(appleState(null, '20', NOW, unknown.f))).toBe('not_configured');
  });
  it('bildirimden yalnız kimlik alınır', () => {
    const body = { signedPayload: jws({ data: { signedTransactionInfo: jws(tx()) } }) };
    expect(appleNotificationId(body)).toBe('10');
    expect(appleNotificationId({ signedPayload: jws({ notificationType: 'TEST', data: {} }) })).toBeNull();
    expect(appleNotificationId({ signedPayload: 'bozuk' })).toBeNull();
    expect(appleNotificationId(null)).toBeNull();
  });
});

describe('Google', () => {
  const TOKEN = 'abcdefghij.AO-J1Ox_123';
  const purchase = (o: object = {}, line: object = {}) => ({
    subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
    startTime: '2026-12-31T10:00:00Z',
    acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
    externalAccountIdentifiers: { obfuscatedExternalAccountId: DEALER },
    lineItems: [
      {
        productId: AYLIK,
        expiryTime: '2027-03-31T10:00:00Z',
        latestSuccessfulOrderId: 'GPA.1..2',
        autoRenewingPlan: { autoRenewEnabled: true },
        ...line,
      },
    ],
    ...o,
  });
  const store = (p: unknown, status = 200) =>
    http({
      'oauth2.googleapis.com': () => res({ access_token: 'T' }),
      subscriptionsv2: () => res(p, status),
    });

  it('yenilenen dönem: başlangıç bitişten geriye hesaplanır', async () => {
    const s = await googleState(google, TOKEN, NOW, store(purchase()).f);
    expect(s).toMatchObject({
      originalId: TOKEN,
      transactionId: 'GPA.1..2',
      kind: 'monthly',
      autoRenew: true,
      needsAcknowledge: true,
      dealerHint: DEALER,
      sandbox: false,
    });
    // 31 Mart − 1 ay = 28 Şubat (ay sonu taşmaz)
    expect(new Date(s.startsAt).toISOString()).toBe('2027-02-28T10:00:00.000Z');
  });
  it('ilk dönem startTime ile başlar; iptal edilmiş ama süresi dolmamış abonelik sürer', async () => {
    const p = purchase(
      {
        subscriptionState: 'SUBSCRIPTION_STATE_CANCELED',
        startTime: '2027-03-10T10:00:00Z',
        testPurchase: {},
      },
      { autoRenewingPlan: { autoRenewEnabled: false } },
    );
    const s = await googleState(google, TOKEN, NOW, store(p).f);
    expect(s).toMatchObject({
      autoRenew: false,
      sandbox: true,
      startsAt: Date.parse('2027-03-10T10:00:00Z'),
    });
  });
  it('ödemesi bekleyen, bulunamayan, mağaza hatası, bozuk jeton', async () => {
    expect(
      await code(
        googleState(
          google,
          TOKEN,
          NOW,
          store(purchase({ subscriptionState: 'SUBSCRIPTION_STATE_PENDING' })).f,
        ),
      ),
    ).toBe('not_active');
    expect(await code(googleState(google, TOKEN, NOW, store({}, 404).f))).toBe('not_found');
    expect(await code(googleState(google, TOKEN, NOW, store({}, 503).f))).toBe('store_unavailable');
    expect(await code(googleState(google, 'a/../b/c/d/e/f', NOW, store({}).f))).toBe('not_found');
    expect(await code(googleState(null, TOKEN, NOW, store({}).f))).toBe('not_configured');
  });
  it('bildirim', () => {
    const msg = (o: object) => ({ message: { data: Buffer.from(JSON.stringify(o)).toString('base64') } });
    const packageName = 'com.aisaasavran.arazitakip';
    expect(
      googleNotificationId(msg({ packageName, subscriptionNotification: { purchaseToken: TOKEN } })),
    ).toEqual({ token: TOKEN, voided: false });
    expect(
      googleNotificationId(msg({ packageName, voidedPurchaseNotification: { purchaseToken: TOKEN } })),
    ).toEqual({ token: TOKEN, voided: true });
    expect(googleNotificationId(msg({ packageName, testNotification: {} }))).toBeNull();
    expect(
      googleNotificationId(msg({ packageName: 'x', subscriptionNotification: { purchaseToken: TOKEN } })),
    ).toBeNull();
    expect(googleNotificationId({})).toBeNull();
  });
});
