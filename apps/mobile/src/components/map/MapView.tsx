import { useEffect, useMemo, useRef, type ComponentType, type Ref } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import { mapHtml } from '@savran/shared';
import type { MapEvent, MapViewProps } from './types';

type WebViewHandle = { injectJavaScript: (script: string) => void };
// react-native-webview tip tanımı (iOS & Android & Windows birleşimi) bu RN sürümüyle `never`a düşüyor;
// kullandığımız özellikler için dar bir tip (çalışma zamanı aynı bileşen).
const WebView = RNWebView as unknown as ComponentType<{
  ref?: Ref<WebViewHandle>;
  originWhitelist: string[];
  source: { html: string; baseUrl?: string };
  javaScriptEnabled: boolean;
  setSupportMultipleWindows: boolean;
  onMessage: (e: { nativeEvent: { data: string } }) => void;
  style: StyleProp<ViewStyle>;
}>;

/** Telefon: harita sayfası WebView içinde. */
export function MapView({ init, onEvent, commandRef, label }: MapViewProps) {
  const ref = useRef<WebViewHandle>(null);
  // İlk görünüm bir kez kurulur; sonraki değişiklikler komutla gider (harita yeniden yüklenmez).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => mapHtml(init), []);
  useEffect(() => {
    if (!commandRef) return;
    commandRef.current = (c) =>
      ref.current?.injectJavaScript(`window.__cmd && window.__cmd(${JSON.stringify(c)}); true;`);
    return () => {
      commandRef.current = null;
    };
  }, [commandRef]);
  return (
    <View style={{ flex: 1 }} accessibilityLabel={label}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://arazi.aisaasavran.com' }}
        javaScriptEnabled
        setSupportMultipleWindows={false}
        onMessage={(e) => {
          try {
            onEvent(JSON.parse(e.nativeEvent.data) as MapEvent);
          } catch {
            // yok say
          }
        }}
        style={{ flex: 1 }}
      />
    </View>
  );
}
