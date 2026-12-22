import { countryList, countryName, tr } from '@savran/i18n';
import { HOME_COUNTRY, trFold } from '@savran/shared';
import { colors, fontFamily, sizes } from '@savran/theme';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { TextField } from './form';
import { Text } from './Text';
import { TopBand } from './ui';
import { keyboardList } from '@/lib/keyboard';

/** Ülke seçimi: kutuya dokununca tam ekran liste; en üstte seçili ülke ve Türkiye, sonra ada göre hepsi. */
export function CountryField({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const t = tr.dealer;
  const close = () => {
    setOpen(false);
    setQuery('');
  };
  const q = trFold(query.trim()) ?? '';
  const all = countryList();
  const first = [...new Set([value, HOME_COUNTRY])].map((code) => ({ code, name: countryName(code) }));
  const rows = q
    ? all.filter((c) => (trFold(c.name) ?? '').includes(q))
    : [...first, ...all.filter((c) => !first.some((f) => f.code === c.code))];
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{t.country}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t.country}: ${countryName(value)}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [s.box, pressed && { opacity: 0.7 }]}
      >
        <Text style={s.value}>{countryName(value)}</Text>
        <Text style={s.change}>{t.countryChange}</Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <View style={{ flex: 1, backgroundColor: colors.page }}>
          <TopBand title={t.countryChoose} onBack={close} />
          <FlatList
            data={rows}
            keyExtractor={(c) => c.code}
            initialNumToRender={20}
            contentContainerStyle={{ padding: sizes.screenPadding, gap: 8, paddingBottom: 40 }}
            {...keyboardList}
            ListHeaderComponent={
              <TextField
                label={t.countrySearch}
                value={query}
                onChangeText={setQuery}
                autoCorrect={false}
                returnKeyType="search"
              />
            }
            ListEmptyComponent={<Text style={s.none}>{t.countryNone}</Text>}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item.code === value }}
                onPress={() => {
                  onChange(item.code);
                  close();
                }}
                style={({ pressed }) => [
                  s.row,
                  item.code === value && { borderColor: colors.blue },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={s.value}>{item.name}</Text>
                {item.code === value ? <Text style={s.change}>✓</Text> : null}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const box = {
  borderWidth: sizes.cardBorder,
  borderColor: colors.border,
  borderRadius: sizes.radius,
  backgroundColor: colors.card,
  paddingHorizontal: 16,
  paddingVertical: 10,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 10,
} as const;
const s = StyleSheet.create({
  label: { fontFamily, fontSize: 16, fontWeight: '600', color: colors.text },
  box: { ...box, minHeight: 54 },
  row: { ...box, minHeight: 58 },
  value: { flexShrink: 1, fontFamily, fontSize: 19, color: colors.text },
  change: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.blue },
  none: { fontFamily, fontSize: 18, color: colors.textSecondary, paddingVertical: 16 },
});
