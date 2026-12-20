import { tr } from '@savran/i18n';
import { colors, fontFamily, sizes } from '@savran/theme';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet, View } from 'react-native';
import { registerForPush } from '@/lib/push';
import { Text } from './Text';
import { BigButton } from './ui';

/**
 * Bildirim izni kapalıysa uyarı + telefonun uygulama ayarlarını açan "Aç" (ISTEKLER 35). Çiftçi Planlarım ve Profil.
 * Ayarlardan dönünce (uygulama öne gelince) tekrar bakılır; izin açıldıysa cihaz hemen kaydedilir ve uyarı kalkar.
 * Web'de push olmadığı için hiçbir şey göstermez. Yeni yerel modül yok (expo-notifications + Linking).
 */
export function NotificationsOff() {
  const [off, setOff] = useState(false);
  const wasOff = useRef(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let alive = true;
    const check = () =>
      void Notifications.getPermissionsAsync()
        .then((p) => {
          if (!alive) return;
          const denied = p.status === 'denied';
          if (wasOff.current && p.granted) void registerForPush();
          wasOff.current = denied;
          setOff(denied);
        })
        .catch(() => undefined);
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  if (!off) return null;
  return (
    <View style={s.box} accessibilityRole="alert">
      <Text style={s.text}>{tr.push.offWarning}</Text>
      <BigButton title={tr.push.open} onPress={() => void Linking.openSettings()} />
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    borderWidth: 2,
    borderColor: colors.warnLine,
    backgroundColor: colors.warnBg,
    borderRadius: sizes.radius,
    padding: 14,
    gap: 10,
  },
  text: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.warnText },
});
