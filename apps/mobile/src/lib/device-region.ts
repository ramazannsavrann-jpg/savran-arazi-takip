import { currencyForLocale, regionOfLocale } from '@savran/shared';
import { NativeModules, Platform } from 'react-native';

/**
 * Telefonun ülke ayarı (GPS değil). expo-localization yeni derlemeyle (build 9) geldiği için eski derlemelerde
 * olmayabilir; bu yüzden React Native'in kendi bilgisi ve Intl kullanılır, hiçbiri yoksa Türkiye.
 */
export function deviceLocale(): string | null {
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined') return navigator.language ?? null;
    if (Platform.OS === 'ios') {
      const s = NativeModules.SettingsManager?.settings as
        { AppleLocale?: string; AppleLanguages?: string[] } | undefined;
      const l = s?.AppleLocale ?? s?.AppleLanguages?.[0];
      if (l && regionOfLocale(l)) return l;
    }
    if (Platform.OS === 'android') {
      const l = NativeModules.I18nManager?.localeIdentifier as string | undefined;
      if (l && regionOfLocale(l)) return l;
    }
  } catch {
    // aşağıdaki yola düş
  }
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale ?? null;
  } catch {
    return null;
  }
}

/** Telefonun bölge ayarındaki ülke (ör. TR, DE); bilinmiyorsa null. */
export function deviceCountry(): string | null {
  return regionOfLocale(deviceLocale());
}

/** Telefonun ülkesinin para birimi (ör. TRY, EUR); ülke bilinmiyorsa NO_CURRENCY. */
export function deviceCurrency(): string {
  return currencyForLocale(deviceLocale());
}
