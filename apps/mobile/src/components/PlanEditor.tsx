import { tr } from '@savran/i18n';
import {
  addProductsToStage,
  AMOUNT_UNITS,
  DEFAULT_UNIT,
  unitLabel,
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
} from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import * as Crypto from 'expo-crypto';
import { router, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CatalogList, type OpenKey } from './CatalogList';
import { FormScreen, Notice, TextField, TextLink } from './form';
import { ConfirmDialog } from './Overlay';
import { ProductForm } from './ProductForm';
import { StageCard } from './PlanView';
import { BigButton, TopBand } from './ui';
import { KEYBOARD_BAR } from '@/lib/keyboard';
import { getSupabase } from '@/lib/supabase';
import { useTextSize } from '@/lib/text-size';
import { clearFrequentCache } from '@/lib/frequent';
import { goBack } from '@/lib/back';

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
  /**
   * "Yeni plan" → müşteri/arazi seçiminden açıldı: kaydedince seçim ekranı yığından çıkar,
   * plan detayından geri basınca Planlar'a dönülür (seçim ekranına değil).
   */
  fromPicker?: boolean;
};

/** Planın karşılaştırma özeti: boş sulamalar ve satır anahtarları sayılmaz. */
function planSnapshot(stages: EditStage[], note: string) {
  const items = stages
    .filter((st) => st.items.length > 0)
    .map((st) => st.items.map((it) => [it.productId, it.productName, it.doseText, it.unit, it.brand]));
  return JSON.stringify([items, note.trim()]);
}

/** Satır anahtarı (yalnız ekranda; sunucuya gitmez). */
let keySeq = 0;
const newKey = () => `i${++keySeq}`;

/**
 * Seçim ekranı: çoklu (sulamaya ekle) ya da tek (bir satırın gübresini değiştir).
 * own: sulama kartındaki "Listede yoksa kendim yazayım" — yazılan gübre doğrudan sulamaya eklenir.
 */
type Picking = { stage: number; replaceKey?: string; own?: boolean };

/**
 * Gübreleme planı yazma/düzenleme (Ramazan, 2026-12-08 sadeleştirmesi):
 * 1. Sulama, 2. Sulama… ; "Gübre ekle" → katalogda birden çok gübre işaretlenir → "N gübreyi ekle" →
 * her gübrenin yanında dekara miktar kutusu + KG/gr/L. Marka ve gübre değiştirme satırın ayrıntısında.
 * Toplam miktar hesaplanmaz. "Kaydet" → plan detayı.
 */
export function PlanEditor(props: PlanEditorProps) {
  /** Ekran başına tek numara: cevap gelmeyip yeniden "Kaydet"e basılırsa ikinci plan açılmaz (KARARLAR 98). */
  const [requestId] = useState(() => (props.planId ? undefined : Crypto.randomUUID()));
  const [stages, setStages] = useState<EditStage[]>(() => {
    const initial = toEditStages(props.initialStages, newKey, (d) => formatNumberTr(d, 3));
    return initial.length ? initial : [{ items: [] }];
  });
  const [note, setNote] = useState(props.initialNote);
  /** Kaydedilmemiş değişiklik var mı (geri basınca sormak için): açılıştaki haliyle karşılaştırılır. */
  const [initialSnapshot] = useState(() =>
    planSnapshot(
      toEditStages(props.initialStages, newKey, (d) => formatNumberTr(d, 3)),
      props.initialNote,
    ),
  );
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
  const [openCats, setOpenCats] = useState<ReadonlySet<OpenKey>>(new Set());

  const navigation = useNavigation();
  /** Geri basıldı, plan kaydedilmemiş: "Plan kaydedilmedi" onayı bekleyen gezinme. */
  const [pendingLeave, setPendingLeave] = useState<{ type: string } | null>(null);
  /** Çıkışa izin verildi (kaydedildi ya da bayi "kaydetmeden çık" dedi). */
  const [leaveOk, setLeaveOk] = useState(false);
  const [savedPlanId, setSavedPlanId] = useState<string | null>(null);
  useEffect(() => {
    if (!savedPlanId || !leaveOk) return;
    // Düzenlemede altta duran plan ekranına dönülür (ikinci kopya açılınca Geri aynı planı yeniden gösteriyordu).
    if (props.planId) {
      return router.dismissTo({
        pathname: '/plans/[id]',
        params: { id: savedPlanId, v: '', saved: String(Date.now()) },
      });
    }
    // Seçim ekranından gelindiyse o ekran da yığından çıkar; plan detayında geri → Planlar.
    if (props.fromPicker && router.canDismiss()) router.dismiss();
    router.replace({ pathname: '/plans/[id]', params: { id: savedPlanId, saved: '1' } });
  }, [savedPlanId, leaveOk, props.fromPicker, props.planId]);
  const dirty =
    planSnapshot(stages, note) !== initialSnapshot ||
    guestName !== (props.guest?.name ?? '') ||
    guestCrop !== (props.guest?.crop ?? '');

  // Telefonun geri tuşu / geri kaydırma (Ramazan, 2026-12-14): bir adım geri gider, plandan habersiz çıkmaz:
  // "Kendim yazayım" formu → gübre listesi; açık kategoriler → kategori listesi; gübre seçimi / ayrıntı → plan;
  // plan ekranı → bir önceki ekran (müşteri/arazi seçimi). Kaydedilmemiş plan varsa önce sorulur.
  usePreventRemove(
    !leaveOk && (writingOwn !== null || picking !== null || detail !== null || dirty),
    ({ data }) => {
      if (writingOwn !== null) {
        setWritingOwn(null);
        if (picking?.own) closePicking();
        return;
      }
      if (picking) {
        if (openCats.size) return setOpenCats(new Set());
        return closePicking();
      }
      if (detail) return setDetail(null);
      setPendingLeave(data.action);
    },
  );
  useEffect(() => {
    if (leaveOk && pendingLeave) navigation.dispatch(pendingLeave as never);
  }, [leaveOk, pendingLeave, navigation]);
  function closePicking() {
    setPicking(null);
    setChosen(new Map());
    setCatalogQuery('');
    setOpenCats(new Set());
    setWritingOwn(null);
  }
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
    const close = closePicking;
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
          onBack={() => (picking.own ? close() : setWritingOwn(null))}
          label={props.label}
          title={tr.catalog.ownTitle}
          subtitle={tr.catalog.ownHint}
        >
          <ProductForm
            initial={{ category: 'other', displayName: writingOwn, formula: '', defaultUnit: DEFAULT_UNIT }}
            onSave={async (input) => {
              const r = await createDealerProduct(getSupabase(), props.dealerId, input);
              if (!r.ok) return tr.catalog.errors[r.error];
              if (picking.own) {
                // Sulama kartından: yazılan gübre doğrudan bu sulamaya eklenir, plan ekranına dönülür.
                setStages((all) =>
                  addProductsToStage(
                    all,
                    picking.stage,
                    [{ id: r.product.id, name: r.product.displayName }],
                    newKey,
                    DEFAULT_UNIT,
                  ),
                );
                setError(null);
                close();
                return null;
              }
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
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.page }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={KEYBOARD_BAR}
      >
        <TopBand
          onBack={() => (openCats.size ? setOpenCats(new Set()) : close())}
          label={props.label}
          title={tr.plan.pickTitle(picking.stage + 1)}
          // Ramazan (2026-12-14): üstte boşluk fazlaydı → açıklama satırı yok (alttaki düğme yeterli).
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
            header={
              <View style={{ gap: 6, marginTop: -8 }}>
                <TextLink title={tr.plan.discard} onPress={close} align="left" danger />
                {/* Ramazan (2026-12-14): kategori kapanınca seçtiği gübre görünmüyordu → seçilenler hep üstte. */}
                {!single && chosen.size > 0 ? (
                  <View style={s.chosen}>
                    <Text style={s.chosenTitle}>{tr.plan.chosenTitle}</Text>
                    <View style={s.chosenRow}>
                      {[...chosen].map(([id, name]) => (
                        <Pressable
                          key={id}
                          accessibilityRole="button"
                          accessibilityLabel={tr.plan.chosenRemove(name)}
                          onPress={() =>
                            setChosen((m) => {
                              const next = new Map(m);
                              next.delete(id);
                              return next;
                            })
                          }
                          style={({ pressed }) => [s.chosenChip, pressed && { opacity: 0.8 }]}
                        >
                          <Text style={s.chosenChipText}>{`✓ ${name}  ✕`}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            }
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
      </KeyboardAvoidingView>
    );
  }

  // --- 2) Satır ayrıntısı: marka, gübreyi değiştir, çıkar ------------------------------------------
  const detailItem = detail ? stages[detail.stage]?.items.find((it) => it.key === detail.key) : undefined;
  if (detail && detailItem) {
    return (
      <FormScreen
        onBack={() => setDetail(null)}
        label={props.label}
        title={tr.plan.itemTitle}
        subtitle={tr.plan.stage(detail.stage + 1)}
      >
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
          requestId,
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
          requestId,
          note,
          stages: draft,
        });
    setBusy(false);
    if (!r.ok) return setError(tr.plan.errors[r.error]);
    clearFrequentCache();
    setSavedPlanId(r.planId);
    setLeaveOk(true);
  };

  return (
    <FormScreen label={props.label} title={props.title} subtitle={props.subtitle} onBack={goBack}>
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
              {/* Ramazan (2026-12-14): miktar yazılan ekranda da "Kendim yazayım". */}
              <TextLink
                title={tr.plan.writeOwnInStage}
                onPress={() => {
                  setPicking({ stage: si, own: true });
                  setWritingOwn('');
                }}
                align="left"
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
      <TextLink title={tr.plan.discard} onPress={goBack} danger />
      <ConfirmDialog
        visible={!!pendingLeave && !leaveOk}
        title={tr.plan.leaveTitle}
        text={tr.plan.leaveText}
        confirm={tr.plan.leaveYes}
        cancel={tr.plan.leaveNo}
        stay
        onConfirm={() => setLeaveOk(true)}
        onCancel={() => setPendingLeave(null)}
      />
    </FormScreen>
  );
}

/** Sulama içindeki bir gübre: adı, dekara miktar kutusu, KG / gr / L, "/dekar"; ayrıntı ve çıkar. */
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
  // Miktar kutusu ve üç birim tek satırda durur; çok dar ekranda ya da çok büyük yazıda birimler hep birlikte alta iner.
  const { width } = useWindowDimensions();
  const { scale } = useTextSize();
  const narrow = width / scale < 385;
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
      {/* Kutu boş durur; soluk "2,5" yazılmış sanılıyordu (müşteri gözüyle inceleme, 2026-12-15). */}
      <Text style={s.doseLabel}>{tr.plan.dosePerDecare}</Text>
      <View style={narrow ? { gap: 8 } : s.doseRow}>
        <TextInput
          accessibilityLabel={`${item.productName}: ${tr.plan.dose}`}
          placeholder={tr.plan.dosePlaceholder}
          placeholderTextColor="#7B8794"
          value={item.doseText}
          onChangeText={onDose}
          keyboardType="decimal-pad"
          inputMode="decimal"
          style={[s.dose, !narrow && s.doseInRow, invalid && { borderColor: '#B42318' }]}
        />
        <View style={s.units}>
          {AMOUNT_UNITS.map((u) => (
            <Pressable
              key={u}
              accessibilityRole="button"
              accessibilityState={{ selected: item.unit === u }}
              accessibilityLabel={`${item.productName}: ${tr.plan.unit} ${unitLabel(u)}`}
              onPress={() => onUnit(u)}
              style={[s.unit, narrow && { flex: 1 }, item.unit === u && s.unitOn]}
            >
              <Text style={[s.unitText, item.unit === u && { color: colors.white }]}>{unitLabel(u)}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {item.doseText.trim() === '' ? <Text style={s.doseExample}>{tr.plan.doseExample}</Text> : null}
      <TextLink title={tr.plan.itemDetails} onPress={onDetails} align="left" />
    </View>
  );
}

const s = StyleSheet.create({
  doseLabel: { fontFamily, fontSize: 15, fontWeight: '700', color: colors.textSecondary, marginBottom: -4 },
  doseExample: { fontFamily, fontSize: 14, color: colors.textSecondary, marginTop: -4 },
  chosen: {
    backgroundColor: colors.blueSoft,
    borderWidth: 1,
    borderColor: '#9CC3F0',
    borderRadius: 14,
    padding: 10,
    gap: 8,
  },
  chosenTitle: { fontFamily, fontSize: 15, fontWeight: '800', color: colors.navy },
  chosenRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chosenChip: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.blue,
    justifyContent: 'center',
  },
  chosenChipText: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.white },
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
  doseRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  // iPhone kutuyu içindeki yazıya göre genişletip son birimi alta düşürüyordu; genişlik yalnız kalan yerdir.
  doseInRow: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, paddingHorizontal: 10 },
  units: { flexDirection: 'row', gap: 6 },
  dose: {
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
    minWidth: 52,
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
