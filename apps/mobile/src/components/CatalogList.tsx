import { tr } from '@savran/i18n';
import {
  listProducts,
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategory,
} from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLatest } from '@/lib/latest';
import { getSupabase } from '@/lib/supabase';
import { Notice, TextField } from './form';
import { Body } from './ui';

/**
 * Katalog listesi: kategori düğmeleri + arama + ürünler (merkezi + bayi). Gübreleme planında ürün
 * seçimi (Faz 7) de bunu kullanır: onSelect verilirse satıra dokununca ürün döner.
 */
export function CatalogList({
  onSelect,
  includeInactive = false,
  header,
  reloadKey = 0,
}: {
  onSelect: (p: Product) => void;
  includeInactive?: boolean;
  header?: ReactElement;
  reloadKey?: number;
}) {
  const [category, setCategory] = useState<ProductCategory | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const latest = useLatest();
  const load = useCallback(() => {
    latest(listProducts(getSupabase(), { category, query: debounced, includeInactive }))
      .then((list) => {
        setItems(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [category, debounced, includeInactive, latest]);

  useEffect(load, [load, reloadKey]);

  const top = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      {header}
      <TextField
        label={tr.catalog.search}
        placeholder={tr.catalog.searchPlaceholder}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      <View style={s.chips}>
        <Chip label={tr.catalog.all} on={!category} onPress={() => setCategory(undefined)} />
        {PRODUCT_CATEGORIES.map((c) => (
          <Chip key={c} label={tr.catalog.categories[c]} on={category === c} onPress={() => setCategory(c)} />
        ))}
      </View>
      {failed ? <Notice kind="error">{tr.catalog.errors.network}</Notice> : null}
    </View>
  );

  return (
    <FlatList
      data={items ?? []}
      keyExtractor={(p) => p.id}
      ListHeaderComponent={top}
      ListEmptyComponent={items ? <Body>{tr.catalog.empty}</Body> : undefined}
      renderItem={({ item, index }) => {
        const prev = items?.[index - 1];
        const showHeading = !category && (!prev || prev.category !== item.category);
        return (
          <View style={{ gap: 10 }}>
            {showHeading ? <Text style={s.heading}>{tr.catalog.categories[item.category]}</Text> : null}
            <ProductRow product={item} onPress={() => onSelect(item)} />
          </View>
        );
      }}
      contentContainerStyle={{ padding: sizes.screenPadding, gap: 10, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    />
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.chip, on && s.chipOn]}
    >
      <Text style={[s.chipText, on && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

export function ProductRow({ product, onPress }: { product: Product; onPress?: () => void }) {
  const meta = [
    product.formula,
    product.defaultUnit,
    product.own ? tr.catalog.own : null,
    product.isActive ? null : tr.catalog.inactive,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.row, !product.isActive && { opacity: 0.6 }, pressed && { opacity: 0.8 }]}
    >
      <Text style={s.name}>{product.displayName}</Text>
      {meta ? <Text style={s.meta}>{meta}</Text> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: sizes.minTouch,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.navy },
  heading: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 10 },
  row: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    padding: 14,
    gap: 2,
    minHeight: 60,
    justifyContent: 'center',
  },
  name: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
