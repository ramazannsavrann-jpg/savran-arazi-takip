import { tr } from '@savran/i18n';
import {
  AMOUNT_UNITS,
  DEFAULT_UNIT,
  formatNumberTr,
  parseDose,
  validateStages,
  type AmountUnit,
  type DraftStage,
} from '@savran/shared';
import { savePlanDraft, type Product } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CatalogList } from './CatalogList';
import { FormScreen, Notice, TextField, TextLink } from './form';
import { StageCard } from './PlanView';
import { BigButton, TopBand } from './ui';
import { getSupabase } from '@/lib/supabase';

type Amount = {
  stage: number;
  /** null: yeni gübre; sayı: düzenlenen satır */
  index: number | null;
  productId: string;
  productName: string;
  formula: string | null;
  unit: AmountUnit;
  doseText: string;
  brand: string;
};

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
};

/**
 * Gübreleme planı yazma/düzenleme: 1. Sulama, 2. Sulama… ; her sulamada "Gübre ekle" → katalogdan seç →
 * dekara miktar + birim (+ isteğe bağlı marka). Toplam miktar hesaplanmaz. "Kaydet" → plan detayı.
 */
export function PlanEditor(props: PlanEditorProps) {
  const [stages, setStages] = useState<DraftStage[]>(
    props.initialStages.length ? props.initialStages : [{ items: [] }],
  );
  const [note, setNote] = useState(props.initialNote);
  const [picking, setPicking] = useState<{ stage: number; keep?: Amount } | null>(null);
  const [amount, setAmount] = useState<Amount | null>(null);
  const [doseError, setDoseError] = useState<string | null>(null);
  const [confirmStage, setConfirmStage] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // --- 1) Katalogdan gübre seçimi ---------------------------------------------------------------
  if (picking) {
    const choose = (p: Product) => {
      setAmount({
        stage: picking.stage,
        index: picking.keep?.index ?? null,
        productId: p.id,
        productName: p.displayName,
        formula: p.formula,
        unit: DEFAULT_UNIT, // ürünün birimi bilinmiyor: her zaman kg, bayi isterse L (KARARLAR 36)
        doseText: picking.keep?.doseText ?? '',
        brand: picking.keep?.brand ?? '',
      });
      setDoseError(null);
      setPicking(null);
    };
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <TopBand label={props.label} title={tr.plan.pickTitle(picking.stage + 1)} />
        <CatalogList
          onSelect={choose}
          header={<TextLink title={tr.plan.discard} onPress={() => setPicking(null)} align="left" />}
        />
      </View>
    );
  }

  // --- 2) Dekara miktar + birim -----------------------------------------------------------------
  if (amount) {
    const set = (patch: Partial<Amount>) => setAmount({ ...amount, ...patch });
    const apply = () => {
      const dose = parseDose(amount.doseText);
      if (dose === null) return setDoseError(tr.plan.errors.invalid_dose);
      const item = {
        productId: amount.productId,
        productName: amount.productName,
        dose,
        unit: amount.unit,
        brand: amount.brand.trim() || null,
      };
      setStages((all) =>
        all.map((st, i) => {
          if (i !== amount.stage) return st;
          const items = [...st.items];
          if (amount.index === null) items.push(item);
          else items[amount.index] = item;
          return { items };
        }),
      );
      setAmount(null);
      setError(null);
    };
    const remove = () => {
      setStages((all) =>
        all.map((st, i) =>
          i === amount.stage ? { items: st.items.filter((_, j) => j !== amount.index) } : st,
        ),
      );
      setAmount(null);
    };
    return (
      <FormScreen label={props.label} title={tr.plan.stage(amount.stage + 1)}>
        <View style={s.productBox}>
          <Text style={s.productName}>{amount.productName}</Text>
          {amount.formula ? <Text style={s.meta}>{amount.formula}</Text> : null}
        </View>
        <TextLink
          title={tr.plan.changeProduct}
          onPress={() => {
            setPicking({ stage: amount.stage, keep: amount });
            setAmount(null);
          }}
          align="left"
        />
        <TextField
          label={tr.plan.dose}
          placeholder={tr.plan.dosePlaceholder}
          value={amount.doseText}
          onChangeText={(t) => {
            set({ doseText: t });
            setDoseError(null);
          }}
          keyboardType="decimal-pad"
          inputMode="decimal"
          autoFocus={amount.index === null}
          error={doseError}
          style={{ fontSize: 30, fontWeight: '800' }}
          onSubmitEditing={apply}
        />
        <View style={{ gap: 6 }}>
          <Text style={s.label}>{tr.plan.unit}</Text>
          <View style={s.units}>
            {AMOUNT_UNITS.map((u) => (
              <Pressable
                key={u}
                accessibilityRole="button"
                accessibilityState={{ selected: amount.unit === u }}
                accessibilityLabel={`${tr.plan.unit}: ${u}`}
                onPress={() => set({ unit: u })}
                style={[s.unit, amount.unit === u && s.unitOn]}
              >
                <Text style={[s.unitText, amount.unit === u && { color: colors.white }]}>{u}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={s.meta}>{tr.plan.perDecare}</Text>
        </View>
        <TextField
          label={`${tr.plan.brand} (${tr.plan.optional})`}
          value={amount.brand}
          onChangeText={(t) => set({ brand: t })}
          maxLength={80}
        />
        <BigButton
          title={amount.index === null ? tr.plan.addToStage(amount.stage + 1) : tr.plan.updateItem}
          onPress={apply}
        />
        {amount.index !== null ? (
          <BigButton variant="secondary" title={tr.plan.removeItem} onPress={remove} />
        ) : null}
        <TextLink title={tr.plan.discard} onPress={() => setAmount(null)} />
      </FormScreen>
    );
  }

  // --- 3) Plan: sulamalar, not, kaydet ----------------------------------------------------------
  const save = async () => {
    const invalid = validateStages(stages);
    if (invalid) return setError(tr.plan.errors[invalid]);
    setError(null);
    setBusy(true);
    const r = await savePlanDraft(getSupabase(), {
      dealerId: props.dealerId,
      fieldId: props.fieldId,
      planId: props.planId,
      baseVersionNo: props.baseVersionNo,
      note,
      stages,
    });
    setBusy(false);
    if (!r.ok) return setError(tr.plan.errors[r.error]);
    router.replace({ pathname: '/plans/[id]', params: { id: r.planId, saved: '1' } });
  };

  return (
    <FormScreen label={props.label} title={props.title} subtitle={props.subtitle}>
      {props.notice ? <Notice kind="info">{props.notice}</Notice> : null}
      {stages.map((st, si) => (
        <StageCard
          key={si}
          stageNo={si + 1}
          empty={tr.plan.stageEmpty}
          lines={st.items.map((it, ii) => ({
            key: `${si}-${ii}`,
            name: it.productName,
            meta: it.brand,
            dose: it.dose,
            unit: it.unit,
            onPress: () => {
              setDoseError(null);
              setAmount({
                stage: si,
                index: ii,
                productId: it.productId,
                productName: it.productName,
                formula: null,
                unit: it.unit,
                doseText: formatNumberTr(it.dose, 3),
                brand: it.brand ?? '',
              });
            },
          }))}
          footer={
            <>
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
                      <TextLink title={tr.plan.cancelNo} onPress={() => setConfirmStage(null)} align="left" />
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
      <TextLink title={tr.plan.discard} onPress={() => router.back()} />
    </FormScreen>
  );
}

const s = StyleSheet.create({
  productBox: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 4,
  },
  productName: { fontFamily, fontSize: 24, fontWeight: '800', color: colors.text },
  label: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  units: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  unit: {
    minWidth: 72,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: sizes.radius,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    backgroundColor: colors.card,
  },
  unitOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  unitText: { fontFamily, fontSize: 22, fontWeight: '800', color: colors.navy },
});
