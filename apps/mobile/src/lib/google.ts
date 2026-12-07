import { completeOAuthRedirect, startGoogleSignIn } from '@savran/supabase-client';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { getSupabase } from './supabase';

export type GoogleResult = { ok: true } | { ok: false; error: 'googleCancelled' | string };

/**
 * Google ile giriş: Supabase'in Google sayfası uygulama içi tarayıcıda açılır, giriş bitince
 * savranarazi://auth/callback adresine dönülür ve kod oturuma çevrilir (PKCE).
 * Not: Expo Go'da dönüş adresi exp://… olur; Supabase izinli adreslerine eklenmiştir.
 */
export async function signInWithGoogle(): Promise<GoogleResult> {
  const supabase = getSupabase();
  const redirectTo = Linking.createURL('auth/callback');
  const start = await startGoogleSignIn(supabase, redirectTo, { skipBrowserRedirect: true });
  if (!start.ok) return start;
  const result = await WebBrowser.openAuthSessionAsync(start.url, redirectTo);
  if (result.type !== 'success') return { ok: false, error: 'googleCancelled' };
  const done = await completeOAuthRedirect(supabase, result.url);
  return done.ok ? { ok: true } : done;
}
