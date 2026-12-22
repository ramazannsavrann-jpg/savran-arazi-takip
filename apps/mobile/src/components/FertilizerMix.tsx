import { tr } from '@savran/i18n';
import {
  fertMixPickList,
  FERT_MIX_ITEMS,
  fertMixGroups,
  fertMixRows,
  fertMixSide,
  productLabel,
  searchFertMix,
  type FertMixItem,
  type FertMixLevel,
} from '@savran/shared';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Notice, TextField } from './form';
import { Body } from './ui';
import { keyboardList } from '@/lib/keyboard';

const TONE: Record<FertMixLevel, { bg: string; fg: string; line: string }> = {
  no: { bg: colors.noBg, fg: colors.noText, line: colors.noLine },
  caution: { bg: colors.warnBg, fg: colors.warnText, line: colors.warnLine },
  unknown: { bg: colors.muted, fg: colors.textSecondary, line: colors.line },
  ok: { bg: colors.okBg, fg: colors.okText, line: colors.okLine },
};
const ORDER: FertMixLevel[] = ['no', 'caution', 'unknown', 'ok'];

/**
 * Gübre Karışımı (bayi ve çiftçi): bir gübre seçilir, aynı bidona konmayacaklar gösterilir. Salt okunur, sabit veri.
 * Planlama ekranına bağlı değildir.
 */
export function FertilizerMix() {
  const t = tr.fertMix;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<FertMixItem | null>(null);
  const found = useMemo(() => searchFertMix(query), [query]);
  const picks = fertMixPickList(found, query.trim() !== '');
  const groups = useMemo(() => (selected ? fertMixGroups(selected) : null), [selected]);

  // Seçim değişince liste baştan açılır (ScrollView yeniden kurulur).
  const choose = (i: FertMixItem | null) => setSelected(i);

  return (
    <ScrollView
      key={selected?.id ?? 'list'}
      contentContainerStyle={{ padding: sizes.screenPadding, gap: 14, paddingBottom: 40 }}
      {...keyboardList}
    >
      <Notice kind="info">{t.rule}</Notice>

      {selected && groups ? (
        <>
          <View style={s.selected}>
            <Text style={s.selectedTitle}>{t.selectedTitle(productLabel(selected.name))}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => choose(null)}
              style={({ pressed }) => [s.change, pressed && { opacity: 0.7 }]}
            >
              <Text style={s.changeText}>{t.change}</Text>
            </Pressable>
          </View>
          {ORDER.filter((lv) => lv !== 'unknown' || groups.unknown.length > 0).map((lv) => (
            <View key={lv} style={[s.group, { borderColor: TONE[lv].line }]}>
              <View style={[s.groupHead, { backgroundColor: TONE[lv].bg }]}>
                <Text style={[s.groupTitle, { color: TONE[lv].fg }]}>{t.groups[lv]}</Text>
              </View>
              {groups[lv].length === 0 ? <Text style={s.row}>{t.groupEmpty}</Text> : null}
              {fertMixRows(groups[lv]).map(({ key, item, names, reason }) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  disabled={!item}
                  onPress={() => item && choose(item)}
                  style={({ pressed }) => [s.rowBox, pressed && { opacity: 0.7 }]}
                >
                  <Text style={s.rowName}>
                    {item ? productLabel(item.name) : `${t.npkGroup}: ${names.join(', ')}`}
                  </Text>
                  {reason && lv !== 'ok' ? (
                    <Text style={[s.reason, { color: TONE[lv].fg }]}>{t.reasons[reason]}</Text>
                  ) : null}
                </Pressable>
              ))}
            </View>
          ))}
        </>
      ) : (
        <>
          <TextField
            label={t.search}
            placeholder={t.search}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          <View style={{ gap: 4 }}>
            <Text style={s.pick}>{t.pick}</Text>
            <Text style={s.hint}>{t.pickHint}</Text>
          </View>
          {found.length === 0 ? <Body>{t.empty}</Body> : null}
          {[
            ...picks.sections.map((x) => ({ c: x.category, list: x.items })),
            ...(picks.singles.length ? [{ c: null, list: picks.singles }] : []),
          ].map(({ c, list }) => {
            return (
              <View key={c ?? 'tekliler'} style={{ gap: 8 }}>
                {c ? <Text style={s.category}>{t.categories[c]}</Text> : null}
                <View style={s.tiles}>
                  {list.map((i) => (
                    <Pressable
                      key={i.id}
                      accessibilityRole="button"
                      accessibilityLabel={productLabel(i.name)}
                      onPress={() => choose(i)}
                      style={({ pressed }) => [s.tile, pressed && { opacity: 0.7 }]}
                    >
                      <Text style={s.tileText}>{productLabel(i.name)}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
          <TwoTanks />
        </>
      )}

      <Text style={s.jar}>{t.jarTest}</Text>
      <Text style={s.source}>{t.source}</Text>
    </ScrollView>
  );
}

/** İki bidonu olanlar için A / B listesi (veriden türetilir). */
function TwoTanks() {
  const t = tr.fertMix;
  const a = FERT_MIX_ITEMS.filter((i) => fertMixSide(i) === 'A').map((i) => productLabel(i.name));
  const b = FERT_MIX_ITEMS.filter((i) => fertMixSide(i) === 'B' && i.category !== 'npk').map((i) =>
    productLabel(i.name),
  );
  const both = FERT_MIX_ITEMS.filter((i) => fertMixSide(i) === 'both').map((i) => productLabel(i.name));
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>{t.twoTanks}</Text>
      <Text style={s.tankLabel}>{t.tankA}</Text>
      <Text style={s.tankList}>{a.join(', ')}</Text>
      <Text style={s.tankLabel}>{t.tankB}</Text>
      <Text style={s.tankList}>{[t.npkGroup, ...b].join(', ')}</Text>
      <Text style={s.tankLabel}>{t.tankBoth}</Text>
      <Text style={s.tankList}>{both.join(', ')}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  pick: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.text },
  hint: { fontFamily, fontSize: 16, color: colors.textSecondary },
  category: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 4 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    minHeight: sizes.minTouch,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  tileText: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.text },
  selected: { backgroundColor: colors.card, ...shadow, borderRadius: sizes.radius, padding: 16, gap: 10 },
  selectedTitle: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.text },
  change: {
    minHeight: sizes.minTouch,
    borderRadius: 12,
    borderWidth: sizes.cardBorder,
    borderColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changeText: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.blue },
  group: { borderRadius: sizes.radius, borderWidth: 1, overflow: 'hidden', backgroundColor: colors.card },
  groupHead: { paddingHorizontal: 14, paddingVertical: 10 },
  groupTitle: { fontFamily, fontSize: 19, fontWeight: '800' },
  row: { fontFamily, fontSize: 17, color: colors.textSecondary, padding: 14 },
  rowBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: 2,
  },
  rowName: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  reason: { fontFamily, fontSize: 15 },
  card: { backgroundColor: colors.card, ...shadow, borderRadius: sizes.radius, padding: 16, gap: 4 },
  cardTitle: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.text, marginBottom: 4 },
  tankLabel: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.navy, marginTop: 6 },
  tankList: { fontFamily, fontSize: 16, color: colors.text },
  jar: { fontFamily, fontSize: 16, color: colors.text },
  source: { fontFamily, fontSize: 15, color: colors.textSecondary },
});
