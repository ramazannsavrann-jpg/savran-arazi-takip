import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { lang, tr } from '@savran/i18n';
import { colors, sizes } from '@savran/theme';
import { useState, type ReactNode } from 'react';
import { Modal, Platform, View } from 'react-native';
import { BigButton } from './ui';

import { dateOf, isoOf } from './date-iso';

export { dateOf, isoOf };

/**
 * Takvimden tarih seçme (Ramazan, 2026-12-09: "Takvimden tarih seçer, tıklar, veri gelir"). Android'de telefonun
 * kendi takvim penceresi; iPhone'da alttan açılan takvim. Seçilince onPick hemen çağrılır, ayrıca düğme yok.
 * children'a "aç" işlevi verilir: düğmeyi çağıran ekran çizer.
 */
export function DatePick({
  value,
  max,
  onPick,
  children,
}: {
  value: string | null | undefined;
  /** En geç seçilebilecek gün (ör. bugün). */
  max?: string;
  onPick: (iso: string) => void;
  children: (open: () => void) => ReactNode;
}) {
  const [iosOpen, setIosOpen] = useState(false);
  const [iosDate, setIosDate] = useState(dateOf(value));
  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: dateOf(value),
        mode: 'date',
        maximumDate: max ? dateOf(max) : undefined,
        onChange: (e, d) => {
          if (e.type === 'set' && d) onPick(isoOf(d));
        },
      });
    } else {
      setIosDate(dateOf(value));
      setIosOpen(true);
    }
  };
  return (
    <>
      {children(open)}
      {Platform.OS === 'ios' ? (
        <Modal visible={iosOpen} transparent animationType="slide" onRequestClose={() => setIosOpen(false)}>
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(16,42,67,0.4)' }}>
            <View style={{ backgroundColor: colors.card, padding: sizes.screenPadding, gap: 10 }}>
              <DateTimePicker
                value={iosDate}
                mode="date"
                display="inline"
                locale={lang()}
                maximumDate={max ? dateOf(max) : undefined}
                onChange={(_e, d) => d && setIosDate(d)}
              />
              <BigButton
                title={tr.common.choose}
                onPress={() => {
                  setIosOpen(false);
                  onPick(isoOf(iosDate));
                }}
              />
              <BigButton variant="cancel" title={tr.common.cancel} onPress={() => setIosOpen(false)} />
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}
