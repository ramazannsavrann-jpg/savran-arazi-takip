import { tr } from '@savran/i18n';
import {
  BUMBLEBEE_EMOJI,
  PESTICIDE_CROP_GROUPS,
  bumblebeeLine,
  cropLabel,
  formatDateTr,
  harvestLabel,
  pestSummary,
  type PesticideCard,
  type PesticideCropGroup,
} from '@savran/shared';
import { getPesticideSourceDate, PESTICIDE_PAGE_SIZE, searchPesticides } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useLatest } from '@/lib/latest';
import { getSupabase } from '@/lib/supabase';
import { Chip, Chips } from './Chip';
import { CropIcon } from './CropIcon';
import { Notice, TextField } from './form';
import { Body } from './ui';

const t = tr.pesticides;
type CropChoice = PesticideCropGroup | 'all';
const CROPS: CropChoice[] = [...PESTICIDE_CROP_GROUPS, 'all'];

/**
 * İlaç Bilgisi listesi (bayi ve çiftçi): arama + bitki düğmeleri + ürün kartları. Salt okunur.
 * Doz ve ruhsat durumu yok; bombus bilgisinin kaynağı (firma adı) yazılmaz.
 */
export function PesticideInfo() {
  const [crop, setCrop] = useState<CropChoice>('domates');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<PesticideCard[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [sourceDate, setSourceDate] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    getPesticideSourceDate(getSupabase())
      .then(setSourceDate)
      .catch(() => setSourceDate(null));
  }, []);

  const latest = useLatest();
  const fetchPage = useCallback(
    (offset: number) =>
      searchPesticides(getSupabase(), {
        query: debounced,
        cropGroup: crop === 'all' ? null : crop,
        offset,
        limit: PESTICIDE_PAGE_SIZE,
      }),
    [crop, debounced],
  );

  const load = useCallback(() => {
    latest(fetchPage(0))
      .then((list) => {
        setItems(list);
        setHasMore(list.length === PESTICIDE_PAGE_SIZE);
        setFailed(false);
        setBusy(false);
      })
      .catch(() => {
        setFailed(true);
        setBusy(false);
      });
  }, [fetchPage, latest]);
  useEffect(load, [load]);

  const loadMore = () => {
    if (busy || !hasMore || !items) return;
    setBusy(true);
    latest(fetchPage(items.length))
      .then((list) => {
        setItems((prev) => [...(prev ?? []), ...list]);
        setHasMore(list.length === PESTICIDE_PAGE_SIZE);
        setFailed(false);
        setBusy(false);
      })
      .catch(() => {
        setFailed(true);
        setBusy(false);
      });
  };

  const harvestSource = sourceDate ? t.sourceHarvest(formatDateTr(sourceDate)) : t.sourceHarvestNoDate;

  const top = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <TextField
        label={t.search}
        placeholder={t.search}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        returnKeyType="search"
      />
      <Chips style={s.cropGrid}>
        {CROPS.map((c) => (
          <Chip
            key={c}
            label={t.crops[c]}
            icon={c === 'all' ? undefined : <CropIcon crop={c} />}
            on={crop === c}
            onPress={() => setCrop(c)}
            style={s.cropChip}
          />
        ))}
      </Chips>
      {failed ? <Notice kind="error">{t.errors.network}</Notice> : null}
    </View>
  );

  return (
    <FlatList
      data={items ?? []}
      keyExtractor={(c) => String(c.id)}
      ListHeaderComponent={top}
      ListEmptyComponent={items && !busy ? <Body>{t.empty}</Body> : undefined}
      ListFooterComponent={
        items && hasMore ? (
          <Pressable
            accessibilityRole="button"
            onPress={loadMore}
            disabled={busy}
            style={({ pressed }) => [s.more, (pressed || busy) && { opacity: 0.7 }]}
          >
            <Text style={s.moreText}>{busy ? tr.common.loading : t.loadMore}</Text>
          </Pressable>
        ) : undefined
      }
      renderItem={({ item }) => <PesticideCardView card={item} harvestSource={harvestSource} />}
      contentContainerStyle={{ padding: sizes.screenPadding, gap: 12, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    />
  );
}

function PesticideCardView({ card, harvestSource }: { card: PesticideCard; harvestSource: string }) {
  const bee = card.cropGroup === 'domates' ? bumblebeeLine(card.bumblebee, t) : null;
  const where = [cropLabel(card.crop), pestSummary(card.pests, t)].filter(Boolean).join(' · ');
  return (
    <View style={s.card}>
      <Text style={s.name}>{card.tradeName}</Text>
      {card.activeIngredient ? <Text style={s.meta}>{card.activeIngredient}</Text> : null}
      <Text style={s.meta}>{where}</Text>
      <Text style={s.harvest}>
        <Text style={s.harvestLabel}>{t.harvestTitle}: </Text>
        {harvestLabel(card, t)}
      </Text>
      {bee ? (
        <View style={[s.bee, bee.tone === 'ok' ? s.beeOk : s.beeWarn]}>
          <Text style={[s.beeText, { color: bee.tone === 'ok' ? colors.okText : colors.warnText }]}>
            {`${BUMBLEBEE_EMOJI} ${bee.text}`}
          </Text>
        </View>
      ) : null}
      <View style={s.footer}>
        <Text style={s.source}>{harvestSource}</Text>
        {bee ? <Text style={s.source}>{t.sourceBumblebee}</Text> : null}
        <Text style={[s.source, { fontWeight: '700', color: colors.text }]}>{t.readLabel}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // Örnek ekrandaki gibi iki sütun, üç sıra (Ramazan onayladı)
  cropGrid: { alignSelf: 'stretch' },
  cropChip: { flexBasis: '48%', flexGrow: 1, justifyContent: 'flex-start' },
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 6,
  },
  name: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.text },
  meta: { fontFamily, fontSize: 17, color: colors.textSecondary },
  harvest: { fontFamily, fontSize: 18, color: colors.text, marginTop: 4 },
  harvestLabel: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  bee: { borderRadius: 12, borderWidth: sizes.cardBorder, padding: 12, marginTop: 4 },
  beeOk: { backgroundColor: colors.okBg, borderColor: colors.okLine },
  beeWarn: { backgroundColor: colors.warnBg, borderColor: colors.warnLine },
  beeText: { fontFamily, fontSize: 18, fontWeight: '700' },
  footer: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 6, paddingTop: 8, gap: 2 },
  source: { fontFamily, fontSize: 15, color: colors.textSecondary },
  more: {
    minHeight: sizes.minTouch + 8,
    borderRadius: sizes.radius,
    borderWidth: sizes.cardBorder,
    borderColor: colors.blue,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  moreText: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.blue },
});
