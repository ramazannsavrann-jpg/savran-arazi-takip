/** Hesap silme (KARARLAR 75): silinen kişi giriş yapamaz; aynı e-postayla yeniden kayıt yeni üye no alır. */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  clearLocalSession,
  createSupabase,
  deleteMyAccount,
  getAccountDeletionInfo,
  getMyProfile,
  signInWithPassword,
  type Database,
} from '@savran/supabase-client';
import { expect, it } from 'vitest';

const env = Object.fromEntries(
  execFileSync('npx', ['supabase', 'status', '-o', 'env'], { encoding: 'utf8' })
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')];
    }),
);
const admin = createClient<Database>(env.API_URL, env.SECRET_KEY, { auth: { persistSession: false } });

it('silinen hesapla giriş olmaz; aynı e-posta yeni üye numarası alır', async () => {
  const email = `${randomUUID().slice(0, 8)}@test.local`;
  const password = 'Sifre-12345!';
  const create = async () => {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: 'Silinecek Kişi' },
    });
    if (error) throw error;
    return data.user.id;
  };
  const client = createSupabase(
    { url: env.API_URL, publishableKey: env.PUBLISHABLE_KEY },
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const first = await create();
  expect((await signInWithPassword(client, email, password)).ok).toBe(true);
  const oldNo = (await getMyProfile(client, first))!.memberNo;
  expect(await getAccountDeletionInfo(client)).toMatchObject({
    kind: 'farmer',
    dealerName: null,
    successor: null,
  });
  expect(await deleteMyAccount(client)).toEqual({ ok: true });
  await clearLocalSession(client);
  expect((await client.auth.getSession()).data.session).toBeNull();
  expect((await signInWithPassword(client, email, password)).ok).toBe(false);

  const second = await create();
  expect((await signInWithPassword(client, email, password)).ok).toBe(true);
  expect((await getMyProfile(client, second))!.memberNo).not.toBe(oldNo);
  await deleteMyAccount(client);
});
