import { tr } from '@savran/i18n';
import { AMOUNT_UNITS, type AmountUnit } from '@savran/shared';
import { PRODUCT_CATEGORIES, type ProductCategory, type ProductInput } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Notice, TextField } from './form';
import { BigButton } from './ui';

/** Bayi ürünü formu: kategori, ad, formül (isteğe bağlı), birim. */
export function ProductForm({
  initial,
  onSave,
}: {
  initial?: ProductInput;
  onSave: (input: ProductInput) => Promise<string | null>;
}) {
  const [category, setCategory] = useState<ProductCategory>(initial?.category ?? 'other');
  const [displayName, setName] = useState(initial?.displayName ?? '');
  const [formula, setFormula] = useState(initial?.formula ?? '');
  const [unit, setUnit] = useState<AmountUnit>(initial?.defaultUnit ?? 'kg');
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setNameError(displayName.trim() ? null : tr.catalog.validation.nameRequired);
    setError(null);
    if (!displayName.trim()) return;
    setBusy(true);
    const failure = await onSave({ category, displayName, formula, defaultUnit: unit });
    setBusy(false);
    if (failure) setError(failure);
  };

  return (
    <View style={{ gap: 18 }}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <Options
        label={tr.catalog.category}
        options={PRODUCT_CATEGORIES.map((c) => ({ value: c, label: tr.catalog.categories[c] }))}
        value={category}
        onChange={setCategory}
      />
      <TextField
        label={tr.catalog.name}
        placeholder={tr.catalog.namePlaceholder}
        value={displayName}
        onChangeText={setName}
        error={nameError}
      />
      <TextField
        label={tr.catalog.formula}
        placeholder={tr.catalog.formulaPlaceholder}
        hint={tr.catalog.optional}
        value={formula}
        onChangeText={setFormula}
        autoCapitalize="none"
      />
      <Options
        label={tr.catalog.unit}
        options={AMOUNT_UNITS.map((u) => ({ value: u, label: u }))}
        value={unit}
        onChange={setUnit}
      />
      <BigButton title={tr.catalog.save} onPress={save} busy={busy} />
    </View>
  );
}

function Options<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      <View style={s.chips} accessibilityRole="radiogroup">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onChange(o.value)}
              style={[s.chip, on && s.chipOn]}
            >
              <Text style={[s.chipText, on && { color: colors.white }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: sizes.minTouch,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.navy },
});
