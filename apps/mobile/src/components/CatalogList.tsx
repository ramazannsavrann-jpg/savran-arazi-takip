import { tr } from '@savran/i18n';
import {
  groupCatalog,
  listActiveSponsors,
  listProducts,
  splitSingles,
  type Product,
  type ProductCategory,
  type Sponsor,
} from '@savran/supabase-client';
import { trFold } from '@savran/shared';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useAuth } from '@/lib/auth';
import { loadFrequent } from '@/lib/frequent';
import { useLatest } from '@/lib/latest';
import { getSupabase } from '@/lib/supabase';
import { Notice, TextField } from './form';
import { BigButton, Body } from './ui';
import { keyboardList, keyboardScroll } from '@/lib/keyboard';

type Row =
  | { kind: 'head'; category: ProductCategory; count: number; open: boolean }
  | { kind: 'item'; product: Product };

/** Açık bölüm anahtarı: kategori adı ya da "sponsor:<id>". */
export type OpenKey = ProductCategory | `sponsor:${string}`;

/**
 * Katalog listesi (KARARLAR 66): kategoriler kapalı gelir, dokununca açılır; üstteki arama bütün
 * katalogda arar ("20" → formülünde 20 geçen NPK'lar, "durdurucu" → Durdurucu kategorisi).
 * Gübreleme planında ürün seçimi de bunu kullanır: onSelect verilirse satıra dokununca ürün döner.
 */
export function CatalogList({
  onSelect,
  includeInactive = false,
  header,
  reloadKey = 0,
  selected,
  frequentDealerId,
  onAddOwn,
  initialQuery = '',
  openCategories,
  onOpenCategoriesChange,
}: {
  onSelect: (p: Product) => void;
  includeInactive?: boolean;
  header?: ReactElement;
  reloadKey?: number;
  /** Verilirse çoklu seçim: satırda seçili işareti görünür, dokunmak seçimi değiştirir (plan yazma). */
  selected?: ReadonlySet<string>;
  /** Verilirse üstte "Sık kullanılanlar": bu bayinin son 30 günde en çok yazdığı gübreler (plan yazma). */
  frequentDealerId?: string;
  /** Verilirse listenin sonunda "Listede yoksa kendiniz yazın" (yazılan arama metniyle çağrılır). */
  onAddOwn?: (name: string) => void;
  /** Açılışta aramada yazılı metin (ör. bayinin az önce yazdığı gübre seçili görünsün). */
  initialQuery?: string;
  /** Verilirse açık kategoriler dışarıdan yönetilir (plan yazmada telefonun geri tuşu kategorileri kapatsın). */
  openCategories?: ReadonlySet<OpenKey>;
  onOpenCategoriesChange?: (open: ReadonlySet<OpenKey>) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [debounced, setDebounced] = useState(initialQuery);
  const [items, setItems] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [ownOpen, setOwnOpen] = useState<ReadonlySet<OpenKey>>(new Set());
  const open = openCategories ?? ownOpen;
  const setOpen = onOpenCategoriesChange ?? setOwnOpen;

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 200);
    return () => clearTimeout(t);
  }, [query]);

  // Katalog bir kez yüklenir (birkaç yüz ürün); arama telefonda yapılır, kategori adında da arar.
  const latest = useLatest();
  const load = useCallback(() => {
    latest(listProducts(getSupabase(), { includeInactive }))
      .then((list) => {
        setItems(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [includeInactive, latest]);

  useEffect(load, [load, reloadKey]);

  // Sık kullanılanlar (KARARLAR 70): kişinin kendi planlarından, kendi gün/adet ayarıyla; bir kez yüklenir;
  // gelmezse ya da yeni başlayanda boşsa bölüm görünmez (plan yazmayı engellemez).
  const { session } = useAuth();
  const userId = session?.user.id;
  const [frequent, setFrequent] = useState<Product[]>([]);
  const [frequentDays, setFrequentDays] = useState(30);
  useEffect(() => {
    if (!frequentDealerId || !userId) return;
    let alive = true;
    // 5 dakika bellekte (lib/frequent); plan kaydı ve ayar değişikliği önbelleği boşaltır.
    loadFrequent(frequentDealerId, userId)
      .then((f) => {
        if (!alive) return;
        setFrequent(f.list);
        setFrequentDays(f.days);
      })
      .catch(() => alive && setFrequent([]));
    return () => {
      alive = false;
    };
  }, [frequentDealerId, userId]);

  // Sponsorlu katalog (KARARLAR 71): açık sponsor yoksa hiçbir şey görünmez.
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  useEffect(() => {
    let alive = true;
    listActiveSponsors(getSupabase())
      .then((list) => alive && setSponsors(list))
      .catch(() => alive && setSponsors([]));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const searching = debounced.trim() !== '';
  const showFrequent = frequent.length > 0 && !searching;

  const rows = useMemo<Row[]>(() => {
    const all = groupCatalog(items ?? [], debounced, (c) => tr.catalog.categories[c]);
    // Aramasızken tek ürünlü kategorinin başlığı yok; ürünü en altta doğrudan seçilir (KARARLAR 77).
    const { groups, singles } = searching ? { groups: all, singles: [] } : splitSingles(all);
    const rest = singles.map((product): Row => ({ kind: 'item', product }));
    return groups
      .flatMap((g) => {
        // Aramada bulunan kategoriler açık gelir; aramasızken yalnız bayinin açtıkları.
        const isOpen = searching || open.has(g.category);
        const head: Row = { kind: 'head', category: g.category, count: g.items.length, open: isOpen };
        return isOpen ? [head, ...g.items.map((product): Row => ({ kind: 'item', product }))] : [head];
      })
      .concat(rest);
  }, [items, debounced, searching, open]);

  const toggle = (c: OpenKey) => {
    const next = new Set(open);
    if (next.has(c)) next.delete(c);
    else next.add(c);
    setOpen(next);
  };

  // Sponsor satırları: katalogun en üstünde, "Sık kullanılanlar"ın üstünde (Ramazan'ın onayladığı çizim).
  const sponsorBlocks = sponsors.map((sp) => {
    const all = (items ?? []).filter((p) => p.sponsorId === sp.id);
    const nameHit = searching && (trFold(sp.name) ?? '').includes(trFold(debounced) ?? '');
    const shown = searching
      ? nameHit
        ? all
        : groupCatalog(
            all.map((p) => ({ ...p, category: 'npk' as const })),
            debounced,
            () => '',
          ).flatMap((g) => g.items)
      : all;
    if (!shown.length) return null;
    const key: OpenKey = `sponsor:${sp.id}`;
    const isOpen = searching || open.has(key);
    return (
      <View key={sp.id} style={{ gap: 10 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          accessibilityLabel={`${tr.catalog.sponsorProducts(sp.name)}, ${tr.catalog.sponsored}`}
          onPress={searching ? undefined : () => toggle(key)}
          style={({ pressed }) => [
            s.head,
            s.sponsorHead,
            isOpen && s.sponsorHeadOpen,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={s.headText} numberOfLines={2}>
            {tr.catalog.sponsorProducts(sp.name)}
          </Text>
          <View style={s.sponsorTag}>
            <Text style={s.sponsorTagText}>{tr.catalog.sponsored}</Text>
          </View>
          <Text style={s.headCount}>{shown.length}</Text>
          {searching ? null : <Text style={s.chevron}>{isOpen ? '▾' : '›'}</Text>}
        </Pressable>
        {isOpen
          ? shown.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                onPress={() => onSelect(p)}
                selected={selected ? selected.has(p.id) : undefined}
              />
            ))
          : null}
      </View>
    );
  });

  const addOwn = onAddOwn ? (
    <View style={s.addOwn}>
      <Text style={s.addOwnText}>{tr.catalog.notListed}</Text>
      <BigButton variant="secondary" title={tr.catalog.writeOwn} onPress={() => onAddOwn(query.trim())} />
    </View>
  ) : null;

  const top = (
    <View style={{ gap: 8, marginBottom: 2 }}>
      {header}
      <TextField
        label={tr.catalog.search}
        placeholder={tr.catalog.searchPlaceholder}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      {/* Ramazan (2026-12-14): listenin sonunda görülmüyordu → aramanın hemen altında. */}
      {addOwn}
      {sponsorBlocks}
      {showFrequent ? (
        <View style={s.freq}>
          <Text style={s.freqTitle}>
            {tr.plan.frequent}
            <Text style={s.freqPeriod}>{` · ${tr.plan.frequentPeriod(frequentDays)}`}</Text>
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={s.freqRow}>
              {frequent.map((p) => {
                const on = !!selected?.has(p.id);
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole={selected ? 'checkbox' : 'button'}
                    accessibilityState={selected ? { checked: on } : undefined}
                    accessibilityLabel={p.displayName}
                    onPress={() => onSelect(p)}
                    style={({ pressed }) => [s.freqChip, on && s.freqChipOn, pressed && { opacity: 0.8 }]}
                  >
                    <Text style={[s.freqText, on && s.freqTextOn]}>
                      {on ? `✓ ${p.displayName}` : p.displayName}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      ) : null}
      {failed ? <Notice kind="error">{tr.catalog.errors.network}</Notice> : null}
    </View>
  );

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => (r.kind === 'head' ? `h:${r.category}` : r.product.id)}
      ListHeaderComponent={top}
      ListEmptyComponent={items ? <Body>{tr.catalog.empty}</Body> : undefined}
      renderItem={({ item }) =>
        item.kind === 'head' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: item.open }}
            onPress={searching ? undefined : () => toggle(item.category)}
            style={({ pressed }) => [s.head, item.open && s.headOpen, pressed && { opacity: 0.85 }]}
          >
            <Text style={s.headText}>{tr.catalog.categories[item.category]}</Text>
            <Text style={s.headCount}>{item.count}</Text>
            {searching ? null : <Text style={s.chevron}>{item.open ? '▾' : '›'}</Text>}
          </Pressable>
        ) : (
          <ProductRow
            product={item.product}
            onPress={() => onSelect(item.product)}
            selected={selected ? selected.has(item.product.id) : undefined}
          />
        )
      }
      contentContainerStyle={{
        paddingHorizontal: sizes.screenPadding,
        paddingTop: 4,
        gap: 10,
        paddingBottom: 40,
      }}
      {...(onAddOwn ? keyboardScroll : keyboardList)} // plan yazmada ekran klavyeye göre kısalır
    />
  );
}

export function ProductRow({
  product,
  onPress,
  selected,
}: {
  product: Product;
  onPress?: () => void;
  /** undefined: seçim yok; true/false: çoklu seçimde işaret kutusu */
  selected?: boolean;
}) {
  // Formül ekranda yazılmaz (Ramazan, 2026-12-08: "18-18-18" altında yine "18-18-18" gereksiz); aramada kullanılır.
  const meta = [product.own ? tr.catalog.own : null, product.isActive ? null : tr.catalog.inactive]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      accessibilityRole={selected === undefined ? 'button' : 'checkbox'}
      accessibilityState={selected === undefined ? undefined : { checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        selected && s.rowOn,
        !product.isActive && { opacity: 0.6 },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {selected === undefined ? null : (
          <View style={[s.box, selected && s.boxOn]}>{selected ? <Text style={s.tick}>✓</Text> : null}</View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.name}>{product.displayName}</Text>
          {meta ? <Text style={s.meta}>{meta}</Text> : null}
          {selected ? (
            <Text style={[s.meta, { color: colors.blue, fontWeight: '700' }]}>{tr.plan.selected}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  freq: {
    backgroundColor: colors.blueSoft,
    borderWidth: 1,
    borderColor: '#9CC3F0',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 6,
  },
  freqTitle: { fontFamily, fontSize: 15, fontWeight: '800', color: colors.navy },
  freqPeriod: { fontFamily, fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  freqRow: { flexDirection: 'row', gap: 6 },
  freqChip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  freqChipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  freqText: { fontFamily, fontSize: 15, fontWeight: '700', color: colors.navy },
  freqTextOn: { color: colors.white },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 60,
    paddingHorizontal: 16,
    borderRadius: sizes.radius,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  headOpen: { backgroundColor: colors.blueSoft, borderColor: '#9CC3F0' },
  headText: { flex: 1, fontFamily, fontSize: 19, fontWeight: '800', color: colors.navy },
  headCount: { fontFamily, fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  chevron: {
    fontFamily,
    fontSize: 24,
    fontWeight: '700',
    color: colors.navy,
    width: 18,
    textAlign: 'center',
  },
  sponsorHead: { backgroundColor: '#FFF8E6', borderColor: '#E3B341', borderWidth: 2 },
  sponsorHeadOpen: { backgroundColor: '#FFF1CC' },
  sponsorTag: { backgroundColor: '#B7791F', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  sponsorTagText: { fontFamily, fontSize: 12, fontWeight: '800', color: colors.white },
  addOwn: { gap: 6 },
  addOwnText: { fontFamily, fontSize: 16, color: colors.textSecondary },
  row: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 14,
    gap: 2,
    minHeight: 60,
    justifyContent: 'center',
  },
  rowOn: { borderColor: colors.blue, borderWidth: 3, backgroundColor: '#EAF4FF' },
  box: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  boxOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  tick: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.white, lineHeight: 26 },
  name: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
