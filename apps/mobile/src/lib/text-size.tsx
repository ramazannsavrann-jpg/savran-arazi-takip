import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppRole } from '@savran/shared';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './auth';

/**
 * Yazı boyutu (Ramazan, 2026-12-09): bayi tarafı varsayılan "Normal" (bir kademe küçük), çiftçi tarafı büyük.
 * Herkes Büyük / Çok büyük seçebilir; seçim cihazda role göre ayrı hatırlanır. Telefonun kendi yazı boyutu
 * ayarı da ayrıca uygulanır. Yalnız yazılar büyür; dokunma alanları zaten en az 48 dp.
 */
export const TEXT_LEVELS = ['normal', 'large', 'xlarge'] as const;
export type TextLevel = (typeof TEXT_LEVELS)[number];

const FACTORS: Record<AppRole, Record<TextLevel, number>> = {
  dealer: { normal: 0.88, large: 1, xlarge: 1.15 },
  // Ramazan, 2026-12-09: çiftçi de bayi gibi Normal başlar; isteyen Yazı boyutu'ndan büyütür.
  farmer: { normal: 0.88, large: 1, xlarge: 1.15 },
};

const key = (role: AppRole) => `savran.textLevel.${role}`;

type Ctx = { scale: number; level: TextLevel; setLevel: (l: TextLevel) => void };
const TextSizeContext = createContext<Ctx>({ scale: 1, level: 'normal', setLevel: () => {} });

export function TextSizeProvider({ children }: { children: ReactNode }) {
  const { role } = useAuth();
  const r: AppRole = role === 'farmer' ? 'farmer' : 'dealer';
  const [levels, setLevels] = useState<Partial<Record<AppRole, TextLevel>>>({});

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(key(r))
      .then((v) => {
        if (alive && (TEXT_LEVELS as readonly string[]).includes(v ?? '')) {
          setLevels((m) => ({ ...m, [r]: v as TextLevel }));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [r]);

  const level = levels[r] ?? 'normal';
  const setLevel = useCallback(
    (l: TextLevel) => {
      setLevels((m) => ({ ...m, [r]: l }));
      void AsyncStorage.setItem(key(r), l).catch(() => {});
    },
    [r],
  );
  return (
    <TextSizeContext.Provider value={{ scale: FACTORS[r][level], level, setLevel }}>
      {children}
    </TextSizeContext.Provider>
  );
}

export function useTextSize(): Ctx {
  return useContext(TextSizeContext);
}
