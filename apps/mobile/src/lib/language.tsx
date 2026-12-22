import AsyncStorage from '@react-native-async-storage/async-storage';
import { isLang, langFormats, pickLang, setAreaUnit, setLang, type Lang } from '@savran/i18n';
import {
  areaUnitFor,
  deviceTimeZone,
  HOME_COUNTRY,
  pickDayZone,
  setDayZone,
  setFormats,
  usesPounds,
  type AreaUnit,
} from '@savran/shared';
import { requireOptionalNativeModule } from 'expo';
import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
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

function apply(l: Lang, unit: AreaUnit, pounds: boolean) {
  setDayZone(pickDayZone(deviceCountry(), deviceTimeZone()));
  setAreaUnit(unit, pounds);
  setLang(l);
  setFormats(langFormats());
}

/** Alan birimi (KARARLAR 107): seçilen birim ve son bilinen bayi ülkesi (açılışta telefonun ülkesi yerine kullanılır). */
const UNIT_KEY = 'savran.areaUnit';
const COUNTRY_KEY = 'savran.areaCountry';

type Shown = { lang: Lang; country: string | null; chosen: string | null };
const unitOf = (s: Shown): AreaUnit => areaUnitFor(s.country, s.chosen);
const poundsOf = (s: Shown): boolean => usesPounds(s.country, unitOf(s));

type Ctx = {
  lang: Lang;
  change: (l: Lang) => void;
  unit: AreaUnit;
  changeUnit: (u: AreaUnit) => void;
  /** Birim seçimi yalnız yurt dışında görünür. */
  unitChoice: boolean;
  /** Bayinin ülkesi öğrenilince; birim değişirse ekranlar bir kez yeniden kurulur. */
  setCountry: (country: string) => void;
};
const LanguageContext = createContext<Ctx>({
  lang: 'tr',
  change: () => {},
  unit: 'decare',
  changeUnit: () => {},
  unitChoice: false,
  setCountry: () => {},
});

const store = (key: string, value: string) => void AsyncStorage.setItem(key, value).catch(() => {});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const now = useRef<Shown | null>(null);
  const update = useCallback((patch: Partial<Shown>) => {
    if (!now.current) return;
    now.current = { ...now.current, ...patch };
    apply(now.current.lang, unitOf(now.current), poundsOf(now.current));
    setShown(now.current);
  }, []);
  const change = useCallback(
    (lang: Lang) => {
      store(KEY, lang);
      update({ lang });
    },
    [update],
  );
  const changeUnit = useCallback(
    (chosen: AreaUnit) => {
      store(UNIT_KEY, chosen);
      update({ chosen });
    },
    [update],
  );
  const setCountry = useCallback(
    (country: string) => {
      if (now.current?.country === country) return;
      store(COUNTRY_KEY, country);
      update({ country });
    },
    [update],
  );
  useEffect(() => {
    let alive = true;
    const read = (key: string) => AsyncStorage.getItem(key).catch(() => null);
    void Promise.all([read(KEY), read(UNIT_KEY), read(COUNTRY_KEY)]).then(([lang, chosen, country]) => {
      if (!alive) return;
      now.current = {
        lang: isLang(lang) ? lang : pickLang(deviceLanguages()),
        chosen,
        country: country ?? deviceCountry(),
      };
      update({});
    });
    return () => {
      alive = false;
    };
  }, [update]);
  // Dil belli olmadan (birkaç milisaniye) hiçbir yazı çizilmez.
  if (!shown) return null;
  const unit = unitOf(shown);
  const unitChoice = shown.country !== null && shown.country !== HOME_COUNTRY;
  return (
    <LanguageContext.Provider value={{ lang: shown.lang, change, unit, changeUnit, unitChoice, setCountry }}>
      <Fragment key={`${shown.lang}-${unit}-${poundsOf(shown)}`}>{children}</Fragment>
    </LanguageContext.Provider>
  );
}

export const useLanguage = (): Ctx => useContext(LanguageContext);
