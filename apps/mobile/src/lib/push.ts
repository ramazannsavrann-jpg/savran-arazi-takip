import { registerPushToken, unregisterPushToken } from '@savran/supabase-client';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { getSupabase } from './supabase';

/**
 * Push bildirimleri (Faz 11, Expo Push). Kural sunucuda (KARARLAR 34); uygulama yalnız:
 *  - çiftçi girişinden sonra izin ister ve cihazı kaydeder,
 *  - bildirime dokununca ilgili planı açar,
 *  - çıkışta cihazı kapatır.
 * Arka plan konum / zamanlanmış hatırlatma YOK. Web'de push yok.
 */

let currentToken: string | null = null;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export type PushSetup = 'registered' | 'denied' | 'unsupported' | 'not_configured' | 'failed';

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

export async function registerForPush(): Promise<PushSetup> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unsupported';
  const id = projectId();
  if (!id) return 'not_configured'; // Expo projesi bağlanınca (EAS) çalışır
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Gübreleme planları',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return 'denied';
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    await registerPushToken(getSupabase(), token, Platform.OS === 'ios' ? 'ios' : 'android');
    currentToken = token;
    return 'registered';
  } catch {
    return 'failed';
  }
}

/** Çıkıştan önce çağrılır: bu cihaz artık bu hesaba bildirim almaz. */
export async function unregisterPush(): Promise<void> {
  if (!currentToken) return;
  try {
    await unregisterPushToken(getSupabase(), currentToken);
  } catch {
    // çıkış engellenmez
  }
  currentToken = null;
}

function openFromNotification(response: Notifications.NotificationResponse | null) {
  if (!response) return;
  const planId = (response.notification.request.content.data as { planId?: string | null } | undefined)
    ?.planId;
  // Plan bildirimi → plan; bayi mesajı (plana bağlı değil) → Bayi mesajları.
  if (planId) router.push({ pathname: '/plans/[id]', params: { id: planId } });
  else router.push('/messages');
}

/** Çiftçi menüsünde: kayıt + bildirime dokununca plan (uygulama kapalıyken açıldıysa da). */
export function usePushForFarmer(userId: string | undefined) {
  useEffect(() => {
    if (!userId || Platform.OS === 'web') return;
    void registerForPush();
    void Notifications.getLastNotificationResponseAsync().then(openFromNotification);
    const sub = Notifications.addNotificationResponseReceivedListener(openFromNotification);
    return () => sub.remove();
  }, [userId]);
}
