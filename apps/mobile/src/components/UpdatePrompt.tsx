import { tr } from '@savran/i18n';
import { formatMegabytes, type AvailableUpdate } from '@savran/shared';
import { colors, fontFamily, sizes } from '@savran/theme';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { checkForUpdate, downloadAndInstall } from '@/lib/app-update';
import { BigButton } from './ui';

const RECHECK_MS = 60 * 60 * 1000; // uygulama arka plandan dönünce en fazla saatte bir bakılır

/**
 * Açılışta (ve öne gelince, saatte bir) yeni sürüm varsa büyük bir pencere: "Güncelle" / "Sonra".
 * "Güncelle" → APK iner → Android kurulum ekranı. "Sonra" bu açılış için kapatır; bir sonraki açılışta yine sorar.
 */
export function UpdatePrompt() {
  const [update, setUpdate] = useState<AvailableUpdate | null>(null);
  const [state, setState] = useState<'offer' | 'downloading' | 'installing' | 'failed'>('offer');
  const [percent, setPercent] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const lastCheck = useRef(0);

  const check = useCallback(() => {
    if (Date.now() - lastCheck.current < RECHECK_MS && lastCheck.current > 0) return;
    lastCheck.current = Date.now();
    void checkForUpdate().then((u) => u && setUpdate(u));
  }, []);

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, [check]);

  if (!update || dismissed) return null;

  const start = async () => {
    setState('downloading');
    setPercent(0);
    try {
      await downloadAndInstall(update, setPercent);
      setState('installing');
    } catch {
      setState('failed');
    }
  };
  const mb = formatMegabytes(update.sizeBytes);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => setDismissed(true)}>
      <View style={s.backdrop}>
        <View style={s.card} accessibilityRole="alert">
          <Text style={s.title}>{tr.update.title}</Text>
          <Text style={s.body}>{tr.update.body}</Text>
          {mb && state === 'offer' ? <Text style={s.meta}>{tr.update.size(mb)}</Text> : null}
          {state === 'downloading' ? (
            <Text style={s.progress} accessibilityLiveRegion="polite">
              {tr.update.downloading(percent)}
            </Text>
          ) : null}
          {state === 'installing' ? (
            <>
              <Text style={s.body}>{tr.update.installHint}</Text>
              <Text style={s.meta}>{tr.update.permissionHint}</Text>
            </>
          ) : null}
          {state === 'failed' ? <Text style={[s.body, { color: '#B42318' }]}>{tr.update.failed}</Text> : null}
          {state !== 'downloading' ? (
            <BigButton
              title={state === 'failed' ? tr.update.retry : tr.update.now}
              onPress={() => void start()}
            />
          ) : null}
          {state !== 'downloading' ? (
            <BigButton variant="secondary" title={tr.update.later} onPress={() => setDismissed(true)} />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16,42,67,0.6)',
    justifyContent: 'center',
    padding: sizes.screenPadding,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 22,
    gap: 14,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
  },
  title: { fontFamily, fontSize: 26, fontWeight: '800', color: colors.text },
  body: { fontFamily, fontSize: 19, color: colors.text, lineHeight: 26 },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  progress: { fontFamily, fontSize: 24, fontWeight: '800', color: colors.navy },
});
