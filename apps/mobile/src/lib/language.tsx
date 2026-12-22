import AsyncStorage from '@react-native-async-storage/async-storage';
import { isLang, langFormats, pickLang, setLang, type Lang } from '@savran/i18n';
import { deviceTimeZone, pickDayZone, setDayZone, setFormats } from '@savran/shared';
import { requireOptionalNativeModule } from 'expo';
import { createContext, Fragment, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { deviceCountry, deviceLocale } from './device-region';

/**
 * Uygulama dili (KARARLAR 88): telefonun dili; hazır diller arasında yoksa İngilizce. Ayarlar / Profil → Dil'den
 * değiştirilir, bu telefonda saklanır. Dil değişince bütün ekranlar yeni dille baştan çizilir (key).
 */
const KEY = 'savran.lang';

function deviceLanguages(): (string | null)[] {
  if (Platform.OS === 'web') return typeof navigator === 'undefined' ? [] : [...navigator.languages];
  try {
    // Eski derlemelerde modül yok; o zaman telefonun bölge ayarındaki dil.
    if (requireOptionalNativeModule('ExpoLocalization')) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const m = require('expo-localization') as typeof import('expo-localization');
      return m.getLocales().map((l) => l.languageTag);
    }
  } catch {
    // aşağıdaki yola düş
  }
  return [deviceLocale()];
}

function apply(l: Lang) {
  setDayZone(pickDayZone(deviceCountry(), deviceTimeZone()));
  setLang(l);
  setFormats(langFormats());
}

type Ctx = { lang: Lang; change: (l: Lang) => void };
const LanguageContext = createContext<Ctx>({ lang: 'tr', change: () => {} });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang | null>(null);
  const change = useCallback((l: Lang) => {
    apply(l);
    set(l);
    void AsyncStorage.setItem(KEY, l).catch(() => {});
  }, []);
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((saved) => {
        if (!alive) return;
        const l = isLang(saved) ? saved : pickLang(deviceLanguages());
        apply(l);
        set(l);
      });
    return () => {
      alive = false;
    };
  }, []);
  // Dil belli olmadan (birkaç milisaniye) hiçbir yazı çizilmez.
  if (!lang) return null;
  return (
    <LanguageContext.Provider value={{ lang, change }}>
      <Fragment key={lang}>{children}</Fragment>
    </LanguageContext.Provider>
  );
}

export const useLanguage = (): Ctx => useContext(LanguageContext);
