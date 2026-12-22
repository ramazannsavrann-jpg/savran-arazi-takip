import { usePathname } from 'expo-router';
import { useMemo } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import { isTabWithBack, tabBack } from '@/lib/tab-back';

/** Parmak soldan bu kadar kayınca geri gider. */
const DISTANCE = 60;

/**
 * iPhone'da "soldan sağa kaydırarak geri" açılan ekranlarda kendiliğinden var, alt menü ekranlarında yok (Ramazan,
 * 2026-12-22: "her şekilde geriye gidebilsin"). Yalnız geri tuşu olan alt menü ekranlarında, ekranın sol kenarındaki
 * boş şeritte çalışır; içerikteki düğmelere karışmaz.
 */
export function EdgeSwipeBack() {
  const path = usePathname();
  const on = Platform.OS === 'ios' && isTabWithBack(path);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_e, g) => g.dx > 8 && g.dx > Math.abs(g.dy),
        onPanResponderRelease: (_e, g) => {
          if (g.dx > DISTANCE && g.dx > Math.abs(g.dy)) tabBack(path);
        },
      }),
    [path],
  );
  return on ? <View style={s.edge} {...pan.panHandlers} /> : null;
}

const s = StyleSheet.create({
  // Üstte Geri tuşu ve altta menü açıkta kalır.
  edge: { position: 'absolute', left: 0, top: 130, bottom: 110, width: 18 },
});
