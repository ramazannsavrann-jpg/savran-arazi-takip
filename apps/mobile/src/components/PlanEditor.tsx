import { tr } from '@savran/i18n';
import {
  addProductsToStage,
  AMOUNT_UNITS,
  DEFAULT_UNIT,
  formatNumberTr,
  fromEditStages,
  toEditStages,
  validateStages,
  type AmountUnit,
  type DraftStage,
  type EditItem,
  type EditStage,
} from '@savran/shared';
import {
  createDealerProduct,
  saveGuestPlanDraft,
  savePlanDraft,
  type Product,
  type ProductCategory,
} from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CatalogList } from './CatalogList';
import { FormScreen, Notice, TextField, TextLink } from './form';
import { ProductForm } from './ProductForm';
import { StageCard } from './PlanView';
import { BigButton, TopBand } from './ui';
import { getSupabase } from '@/lib/supabase';

export type PlanEditorProps = {
  dealerId: string;
  /** Üst bant: çiftçi adı, arazi · ürün · alan */
  label: string;
  subtitle?: string;
  title: string;
  notice?: string;
  initialStages: DraftStage[];
  initialNote: string;
  /** Yeni plan */
  fieldId?: string;
  /** Düzenleme */
  planId?: string;
  baseVersionNo?: number;
  /** Kayıtsız çiftçi planı: isim ve ekili ürün isteğe bağlı (Ramazan, 2026-12-13). */
  guest?: { name: string; crop: string };
};

/** Satır anahtarı (yalnız ekranda; sunucuya gitmez). */
let keySeq = 0;
const newKey = () => `i${++keySeq}`;

/** Seçim ekranı: çoklu (sulamaya ekle) ya da tek (bir satırın gübresini değiştir). */
type Picking = { stage: number; replaceKey?: string };

/**
 * Gübreleme planı yazma/düzenleme (Ramazan, 2026-12-08 sadeleştirmesi):
 * 1. Sulama, 2. Sulama… ; "Gübre ekle" → katalogda birden çok gübre işaretlenir → "N gübreyi ekle" →
 * her gübrenin yanında dekara miktar kutusu + kg/L. Marka ve gübre değiştirme satırın ayrıntısında.
 * Toplam miktar hesaplanmaz. "Kaydet" → plan detayı.
 */
export function PlanEditor(props: PlanEditorProps) {
  const [stages, setStages] = useState<EditStage[]>(() => {
    const initial = toEditStages(props.initialStages, newKey, (d) => formatNumberTr(d, 3));
    return initial.length ? initial : [{ items: [] }];
  });
  const [note, setNote] = useState(props.initialNote);
  const [guestName, setGuestName] = useState(props.guest?.name ?? '');
  const [guestCrop, setGuestCrop] = useState(props.guest?.crop ?? '');
  const [picking, setPicking] = useState<Picking | null>(null);
  const [chosen, setChosen] = useState<Map<string, string>>(new Map());
  const [detail, setDetail] = useState<{ stage: number; key: string } | null>(null);
  /** Listede olmayan gübreyi bayi kendisi yazıyor (KARARLAR 66); değer: aramaya yazdığı metin. */
  const [writingOwn, setWritingOwn] = useState<string | null>(null);
  const [catalogReload, setCatalogReload] = useState(0);
  /** Bayinin yazdığı gübre listeye dönünce aramada görünsün (seçili). */
  const [catalogQuery, setCatalogQuery] = useState('');
  const [openCats, setOpenCats] = useState<ReadonlySet<ProductCategory>>(new Set());

  // Telefonun geri tuşu / geri kaydırma (Ramazan, 2026-12-14): plan ekranından çıkmaz, bir adım geri gider:
  // "Kendim yazayım" formu → gübre listesi; açık kategoriler → kategori listesi; gübre seçimi / gübre ayrıntısı → plan.
  usePreventRemove(writingOwn !== null || picking !== null || detail !== null, () => {
    if (writingOwn !== null) return setWritingOwn(null);
    if (picking) {
      if (openCats.size) return setOpenCats(new Set());
      setPicking(null);
      setChosen(new Map());
      setCatalogQuery('');
      return;
    }
    setDetail(null);
  });
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [confirmStage, setConfirmStage] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const insets = useSafeAreaInsets();

  const updateItem = (stage: number, key: string, patch: Partial<EditItem>) =>
    setStages((all) =>
      all.map((st, i) =>
        i === stage ? { items: st.items.map((it) => (it.key === key ? { ...it, ...patch } : it)) } : st,
      ),
    );
  const removeItem = (stage: number, key: string) =>
    setStages((all) =>
      all.map((st, i) => (i === stage ? { items: st.items.filter((it) => it.key !== key) } : st)),
    );

  // --- 1) Katalogdan seçim ----------------------------------------------------------------------
  if (picking) {
    const single = picking.replaceKey !== undefined;
    const close = () => {
      setPicking(null);
      setChosen(new Map());
      setCatalogQuery('');
      setOpenCats(new Set());
    };
    const toggle = (p: Product) => {
      if (single) {
        updateItem(picking.stage, picking.replaceKey!, { productId: p.id, productName: p.displayName });
        close();
        return;
      }
      setChosen((m) => {
        const next = new Map(m);
        if (next.has(p.id)) next.delete(p.id);
        else next.set(p.id, p.displayName);
        return next;
      });
    };
    if (writingOwn !== null) {
      return (
        <FormScreen
          onBack={() => setWritingOwn(null)}
          label={props.label}
          title={tr.catalog.ownTitle}
          subtitle={tr.catalog.ownHint}
        >
          <ProductForm
            initial={{ category: 'other', displayName: writingOwn, formula: '', defaultUnit: DEFAULT_UNIT }}
            onSave={async (input) => {
              const r = await createDealerProduct(getSupabase(), props.dealerId, input);
              if (!r.ok) return tr.catalog.errors[r.error];
              setCatalogQuery(r.product.displayName);
              setWritingOwn(null);
              setCatalogReload((n) => n + 1);
              toggle(r.product); // yazılan gübre seçili gelir
              return null;
            }}
          />
        </FormScreen>
      );
    }
    const addChosen = () => {
      const products = [...chosen].map(([id, name]) => ({ id, name }));
      // Ürünün birimi bilinmiyor: her zaman kg gelir, bayi isterse L seçer (KARARLAR 36).
      setStages((all) => addProductsToStage(all, picking.stage, products, newKey, DEFAULT_UNIT));
      setError(null);
      close();
    };
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <TopBand
          label={props.label}
          title={tr.plan.pickTitle(picking.stage + 1)}
          subtitle={single ? undefined : tr.plan.pickHint}
        />
        <View style={{ flex: 1 }}>
          <CatalogList
            onSelect={toggle}
            selected={single ? undefined : new Set(chosen.keys())}
            frequentDealerId={props.dealerId}
            reloadKey={catalogReload}
            onAddOwn={setWritingOwn}
            initialQuery={catalogQuery}
            openCategories={openCats}
            onOpenCategoriesChange={setOpenCats}
            header={<TextLink title={tr.plan.discard} onPress={close} align="left" danger />}
          />
        </View>
        {single ? null : (
          <View style={[s.bottomBar, { paddingBottom: 12 + insets.bottom }]}>
            <BigButton
              title={tr.plan.addSelected(chosen.size, picking.stage + 1)}
              onPress={addChosen}
              disabled={chosen.size === 0}
            />
          </View>
        )}
      </View>
    );
  }

  // --- 2) Satır ayrıntısı: marka, gübreyi değiştir, çıkar ------------------------------------------
  const detailItem = detail ? stages[detail.stage]?.items.find((it) => it.key === detail.key) : undefined;
  if (detail && detailItem) {
    return (
      <FormScreen label={props.label} title={tr.plan.itemTitle} subtitle={tr.plan.stage(detail.stage + 1)}>
        <View style={s.productBox}>
          <Text style={s.productName}>{detailItem.productName}</Text>
        </View>
        <TextLink
          title={tr.plan.changeProduct}
          onPress={() => setPicking({ stage: detail.stage, replaceKey: detail.key })}
          align="left"
        />
        <TextField
          label={`${tr.plan.brand} (${tr.plan.optional})`}
          value={detailItem.brand}
          onChangeText={(t) => updateItem(detail.stage, detail.key, { brand: t })}
          maxLength={80}
        />
        <BigButton title={tr.plan.updateItem} onPress={() => setDetail(null)} />
        <BigButton
          variant="secondary"
          title={tr.plan.removeItem}
          onPress={() => {
            removeItem(detail.stage, detail.key);
            setDetail(null);
          }}
        />
      </FormScreen>
    );
  }

  // --- 3) Plan: sulamalar (satırda miktar + birim), not, kaydet ------------------------------------
  const save = async () => {
    const { stages: draft, invalidKeys } = fromEditStages(stages);
    if (invalidKeys.length) {
      setInvalid(new Set(invalidKeys));
      return setError(tr.plan.doseMissing);
    }
    const bad = validateStages(draft);
    if (bad) return setError(tr.plan.errors[bad]);
    setInvalid(new Set());
    setError(null);
    setBusy(true);
    const r = props.guest
      ? await saveGuestPlanDraft(getSupabase(), {
          dealerId: props.dealerId,
          planId: props.planId,
          baseVersionNo: props.baseVersionNo,
          guestName,
          crop: guestCrop,
          note,
          stages: draft,
        })
      : await savePlanDraft(getSupabase(), {
          dealerId: props.dealerId,
          fieldId: props.fieldId,
          planId: props.planId,
          baseVersionNo: props.baseVersionNo,
          note,
          stages: draft,
        });
    setBusy(false);
    if (!r.ok) return setError(tr.plan.errors[r.error]);
    router.replace({ pathname: '/plans/[id]', params: { id: r.planId, saved: '1' } });
  };

  return (
    <FormScreen
      label={props.label}
      title={props.title}
      subtitle={props.subtitle}
      onBack={() => router.back()}
    >
      {props.notice ? <Notice kind="info">{props.notice}</Notice> : null}
      {props.guest ? (
        <>
          <TextField
            label={`${tr.plan.guest.name} (${tr.plan.optional})`}
            value={guestName}
            onChangeText={setGuestName}
            maxLength={120}
            autoCapitalize="words"
          />
          <TextField
            label={`${tr.plan.guest.crop} (${tr.plan.optional})`}
            value={guestCrop}
            onChangeText={setGuestCrop}
            maxLength={80}
          />
        </>
      ) : null}
      {stages.map((st, si) => (
        <StageCard
          key={si}
          stageNo={si + 1}
          empty={st.items.length === 0 ? tr.plan.stageEmpty : undefined}
          lines={[]}
          perDecare={st.items.length > 0}
          footer={
            <>
              {st.items.map((it) => (
                <ItemRow
                  key={it.key}
                  item={it}
                  invalid={invalid.has(it.key)}
                  onDose={(t) => {
                    updateItem(si, it.key, { doseText: t });
                    if (invalid.has(it.key)) {
                      setInvalid((v) => {
                        const n = new Set(v);
                        n.delete(it.key);
                        return n;
                      });
                    }
                  }}
                  onUnit={(u) => updateItem(si, it.key, { unit: u })}
                  onDetails={() => setDetail({ stage: si, key: it.key })}
                  onRemove={() => removeItem(si, it.key)}
                />
              ))}
              <BigButton
                variant="secondary"
                title={tr.plan.addItem}
                onPress={() => setPicking({ stage: si })}
              />
              {stages.length > 1 ? (
                confirmStage === si && st.items.length > 0 ? (
                  <View style={{ gap: 8 }}>
                    <Notice kind="error">{tr.plan.removeStageConfirm}</Notice>
                    <View style={{ flexDirection: 'row', gap: 20, flexWrap: 'wrap' }}>
                      <TextLink
                        title={tr.plan.removeStageYes}
                        onPress={() => {
                          setStages((all) => all.filter((_, i) => i !== si));
                          setConfirmStage(null);
                        }}
                        align="left"
                      />
                      <TextLink
                        title={tr.plan.cancelNo}
                        onPress={() => setConfirmStage(null)}
                        align="left"
                        danger
                      />
                    </View>
                  </View>
                ) : (
                  <TextLink
                    title={tr.plan.removeStage}
                    onPress={() =>
                      st.items.length === 0
                        ? setStages((all) => all.filter((_, i) => i !== si))
                        : setConfirmStage(si)
                    }
                    align="left"
                  />
                )
              ) : null}
            </>
          }
        />
      ))}
      <BigButton
        variant="secondary"
        title={tr.plan.addStage}
        onPress={() => setStages((all) => [...all, { items: [] }])}
      />
      <TextField
        label={`${tr.plan.note} (${tr.plan.optional})`}
        placeholder={tr.plan.notePlaceholder}
        hint={tr.plan.noteHint}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={2000}
        style={{ minHeight: 110, paddingTop: 14, textAlignVertical: 'top' }}
      />
      {error ? <Notice kind="error">{error}</Notice> : null}
      <BigButton title={tr.plan.save} onPress={save} busy={busy} />
      <TextLink title={tr.plan.discard} onPress={() => router.back()} danger />
    </FormScreen>
  );
}

/** Sulama içindeki bir gübre: adı, dekara miktar kutusu, kg / L, "/dekar"; ayrıntı ve çıkar. */
function ItemRow({
  item,
  invalid,
  onDose,
  onUnit,
  onDetails,
  onRemove,
}: {
  item: EditItem;
  invalid: boolean;
  onDose: (t: string) => void;
  onUnit: (u: AmountUnit) => void;
  onDetails: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={[s.item, invalid && s.itemInvalid]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.itemName}>{item.productName}</Text>
          {item.brand.trim() ? <Text style={s.meta}>{item.brand.trim()}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.productName}: ${tr.plan.removeShort}`}
          onPress={onRemove}
          hitSlop={8}
          style={s.removeBtn}
        >
          <Text style={s.removeText}>{tr.plan.removeShort}</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput
          accessibilityLabel={`${item.productName}: ${tr.plan.dose}`}
          placeholder={tr.plan.dosePlaceholder}
          placeholderTextColor="#7B8794"
          value={item.doseText}
          onChangeText={onDose}
          keyboardType="decimal-pad"
          inputMode="decimal"
          style={[s.dose, invalid && { borderColor: '#B42318' }]}
        />
        {AMOUNT_UNITS.map((u) => (
          <Pressable
            key={u}
            accessibilityRole="button"
            accessibilityState={{ selected: item.unit === u }}
            accessibilityLabel={`${item.productName}: ${tr.plan.unit} ${u}`}
            onPress={() => onUnit(u)}
            style={[s.unit, item.unit === u && s.unitOn]}
          >
            <Text style={[s.unitText, item.unit === u && { color: colors.white }]}>{u}</Text>
          </Pressable>
        ))}
      </View>
      <TextLink title={tr.plan.itemDetails} onPress={onDetails} align="left" />
    </View>
  );
}

const s = StyleSheet.create({
  productBox: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 4,
  },
  productName: { fontFamily, fontSize: 24, fontWeight: '800', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  item: {
    borderWidth: 1,
    borderColor: '#C9D6E2',
    borderRadius: sizes.radius,
    padding: 12,
    gap: 8,
    backgroundColor: colors.card,
  },
  itemInvalid: { borderColor: '#B42318', borderWidth: 2, backgroundColor: '#FEF3F2' },
  itemName: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text },
  removeBtn: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 6 },
  removeText: {
    fontFamily,
    fontSize: 16,
    fontWeight: '700',
    color: '#B42318',
    textDecorationLine: 'underline',
  },
  dose: {
    flex: 1,
    minWidth: 90,
    minHeight: 60,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    borderRadius: sizes.radius,
    paddingHorizontal: 14,
    fontFamily,
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    backgroundColor: colors.card,
  },
  unit: {
    minWidth: 56,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: sizes.radius,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  unitOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  unitText: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.navy },
  bottomBar: {
    paddingHorizontal: sizes.screenPadding,
    paddingTop: 12,
    backgroundColor: colors.page,
    borderTopWidth: 1,
    borderTopColor: '#C9D6E2',
  },
});
