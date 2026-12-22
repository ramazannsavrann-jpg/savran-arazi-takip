import { Inter_400Regular, Inter_700Bold, Inter_800ExtraBold, useFonts } from '@expo-google-fonts/inter';
import { colors, fontFamily } from '@savran/theme';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AnimatedSplash } from '@/components/AnimatedSplash';
import { UpdatePrompt } from '@/components/UpdatePrompt';
import { AuthProvider } from '@/lib/auth';
import { DealerStatusProvider } from '@/lib/dealer-status';
import { LanguageProvider } from '@/lib/language';
import { applyOtaUpdateOnLaunch } from '@/lib/ota-update';
import { TextSizeProvider } from '@/lib/text-size';
import { EdgeSwipeBack } from '@/components/EdgeSwipeBack';
import { KeyboardDone } from '@/components/KeyboardDone';
import { SubscriptionGate } from '@/components/SubscriptionGate';
import { ConnectionGate } from '@/components/ConnectionGate';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  // Inter, tek aile adı altında üç kalınlık (400/700/800); fontWeight ile seçilir.
  const [loaded, error] = useFonts([
    {
      fontFamily,
      fontDefinitions: [
        { path: Inter_400Regular, weight: 400 },
        { path: Inter_700Bold, weight: 700 },
        { path: Inter_800ExtraBold, weight: 800 },
      ],
    },
  ]);

  // Hareketli açılış: yazı tipi yüklenince bir kez (soğuk açılış); uygulama arkada açılır.
  const [intro, setIntro] = useState(true);
  const endIntro = useCallback(() => setIntro(false), []);

  // Otomatik güncelleme: açılışta bir kez bakılır (KARARLAR 85).
  useEffect(() => {
    applyOtaUpdateOnLaunch();
  }, []);

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <LanguageProvider>
      <AuthProvider>
        <TextSizeProvider>
          <DealerStatusProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }} />
            <SubscriptionGate />
            <ConnectionGate />
            <EdgeSwipeBack />
            <KeyboardDone />
            <UpdatePrompt />
            {intro ? <AnimatedSplash onDone={endIntro} /> : null}
          </DealerStatusProvider>
        </TextSizeProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
