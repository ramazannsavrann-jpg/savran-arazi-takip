import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { getSupabase } from './supabase';

export type AppleResult = { ok: true } | { ok: false; error: 'appleCancelled' | 'appleFailed' | 'network' };

/** Apple ile giriş yalnız iPhone'da (Apple kuralı 4.8: Google girişinin yanında eşdeğer seçenek). */
export async function isAppleSignInAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

/**
 * Apple'ın kendi giriş penceresi açılır; dönen kimlik belgesi Supabase'e verilir (signInWithIdToken).
 * Nonce: Apple'a SHA-256 özeti, Supabase'e ham hâli gider (tekrar oynatmaya karşı).
 * Apple adı yalnız ilk girişte verir; o an profilde ad boşsa yazılır.
 */
export async function signInWithApple(): Promise<AppleResult> {
  const rawNonce = `${Crypto.randomUUID()}${Crypto.randomUUID()}`;
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (e) {
    const code = (e as { code?: string }).code;
    return { ok: false, error: code === 'ERR_REQUEST_CANCELED' ? 'appleCancelled' : 'appleFailed' };
  }
  if (!credential.identityToken) return { ok: false, error: 'appleFailed' };

  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
    nonce: rawNonce,
  });
  if (error || !data.user) {
    return { ok: false, error: error?.message?.toLowerCase().includes('fetch') ? 'network' : 'appleFailed' };
  }

  const name = [credential.fullName?.givenName, credential.fullName?.familyName]
    .filter((p): p is string => !!p && p.trim() !== '')
    .join(' ')
    .trim();
  if (name) {
    await supabase.auth.updateUser({ data: { full_name: name } }).catch(() => undefined);
    await supabase
      .from('profiles')
      .update({ full_name: name })
      .eq('id', data.user.id)
      .is('full_name', null)
      .then(
        () => undefined,
        () => undefined,
      );
  }
  return { ok: true };
}
