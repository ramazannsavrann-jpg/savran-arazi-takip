import { colors, fontFamily, sizes } from '@savran/theme';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { BigButton } from './ui';

/** Ortada onay penceresi (KARARLAR 56): başlık, açıklama, kırmızı onay + Vazgeç. */
export function ConfirmDialog({
  visible,
  title,
  text,
  confirm,
  cancel,
  busy,
  stay,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  text?: string;
  confirm: string;
  cancel: string;
  busy?: boolean;
  /** İkinci düğme "Yazmaya devam et" gibi güvenli seçenekse mavi çerçeveli (kırmızı değil). */
  stay?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={s.dim}>
        <View style={s.dialog} accessibilityViewIsModal>
          <Text style={s.title} accessibilityRole="header">
            {title}
          </Text>
          {text ? <Text style={s.text}>{text}</Text> : null}
          <BigButton title={confirm} onPress={onConfirm} busy={busy} style={{ backgroundColor: '#B42318' }} />
          <BigButton
            variant={stay ? 'secondary' : 'cancel'}
            title={cancel}
            onPress={onCancel}
            disabled={busy}
          />
        </View>
      </View>
    </Modal>
  );
}

/** Alttan kısa bildirim (snackbar): birkaç saniye görünür, kendiliğinden kaybolur. */
export function Toast({ text, onHide }: { text: string | null; onHide: () => void }) {
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState(text);
  if (text !== shown) setShown(text);
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(onHide, 3500);
    return () => clearTimeout(t);
  }, [text, onHide]);
  if (!shown) return null;
  return (
    <View
      style={[s.toast, { bottom: insets.bottom + 16 }]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      pointerEvents="none"
    >
      <Text style={s.toastText}>✓ {shown}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  dim: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'center',
    padding: sizes.screenPadding + 4,
  },
  dialog: { backgroundColor: colors.card, borderRadius: 24, padding: 22, gap: 12 },
  title: { fontFamily, fontSize: 21, fontWeight: '800', color: colors.text },
  text: { fontFamily, fontSize: 16, lineHeight: 23, color: colors.textSecondary, marginBottom: 4 },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: colors.text,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  toastText: { fontFamily, fontSize: 16, fontWeight: '600', color: colors.white },
});
