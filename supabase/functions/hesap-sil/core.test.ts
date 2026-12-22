import { createClient } from '@supabase/supabase-js';
import { generateKeyPairSync, verify } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { appleRefreshToken, appleSubject, CLIENT_ID, revokeApple, userHeaders } from './core';

const NOW = Date.parse('2027-02-12T09:00:00Z');
const ec = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const cfg = {
  teamId: 'TEAM',
  keyId: 'KEY1',
  privateKey: ec.privateKey.export({ type: 'pkcs8', format: 'pem' }) as string,
};
const idToken = (sub: string) =>
  `h.${Buffer.from(JSON.stringify({ sub, ad: 'Çiğdem' })).toString('base64url')}.s`;
function http(status: number, body: unknown = {}) {
  const calls: { url: string; form: URLSearchParams }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, form: new URLSearchParams(init.body as string) });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe('Apple bağlantısının kaldırılması', () => {
  it('Apple kimliğini bulur', () => {
    expect(
      appleSubject([
        { provider: 'google', id: 'g' },
        { provider: 'apple', identity_data: { sub: 'a1' } },
      ]),
    ).toBe('a1');
    expect(appleSubject([{ provider: 'email', id: 'e' }])).toBeNull();
    expect(appleSubject(undefined)).toBeNull();
  });

  it('kodu jetona çevirir; istek imzalıdır', async () => {
    const h = http(200, { refresh_token: 'r1', id_token: idToken('a1') });
    expect(await appleRefreshToken(cfg, 'kod', 'a1', NOW, h.f)).toBe('r1');
    const { url, form } = h.calls[0]!;
    expect(url).toBe('https://appleid.apple.com/auth/token');
    expect(form.get('code')).toBe('kod');
    expect(form.get('client_id')).toBe(CLIENT_ID);
    const [head, claims, sig] = form.get('client_secret')!.split('.') as [string, string, string];
    expect(JSON.parse(Buffer.from(head, 'base64url').toString())).toMatchObject({
      alg: 'ES256',
      kid: 'KEY1',
    });
    expect(JSON.parse(Buffer.from(claims, 'base64url').toString())).toEqual({
      iss: 'TEAM',
      iat: NOW / 1000,
      exp: NOW / 1000 + 300,
      aud: 'https://appleid.apple.com',
      sub: CLIENT_ID,
    });
    expect(
      verify(
        'sha256',
        Buffer.from(`${head}.${claims}`),
        { key: ec.publicKey, dsaEncoding: 'ieee-p1363' },
        Buffer.from(sig, 'base64url'),
      ),
    ).toBe(true);
  });

  it('başka Apple hesabının bağlantısına dokunmaz', async () => {
    const h = http(200, { refresh_token: 'r1', id_token: idToken('baskasi') });
    expect(await appleRefreshToken(cfg, 'kod', 'a1', NOW, h.f)).toBeNull();
  });

  it('geçersiz kodda null döner', async () => {
    expect(
      await appleRefreshToken(cfg, 'eski', 'a1', NOW, http(400, { error: 'invalid_grant' }).f),
    ).toBeNull();
  });

  it('jetonu iptal eder', async () => {
    const h = http(200);
    expect(await revokeApple(cfg, 'r1', NOW, h.f)).toBe(true);
    expect(h.calls[0]!.url).toBe('https://appleid.apple.com/auth/revoke');
    expect(h.calls[0]!.form.get('token')).toBe('r1');
    expect(h.calls[0]!.form.get('token_type_hint')).toBe('refresh_token');
    expect(await revokeApple(cfg, 'r1', NOW, http(400).f)).toBe(false);
  });
});

it('kişinin jetonu Apple adımından önceki isteklerde tek kez gider', async () => {
  const sent: string[] = [];
  const db = createClient('http://ornek.localhost', 'anahtar', {
    auth: { persistSession: false },
    global: {
      headers: userHeaders('Bearer a.b.c'),
      fetch: async (_url, init) => {
        sent.push(new Headers(init?.headers).get('authorization') ?? '');
        return new Response('{"id":"1"}', { headers: { 'content-type': 'application/json' } });
      },
    },
  });
  await db.auth.getUser('a.b.c');
  await db.rpc('delete_my_account');
  expect(sent).toEqual(['Bearer a.b.c', 'Bearer a.b.c']);
});
