import { tr } from '@savran/i18n';
import { PRODUCT_CATEGORIES, type ProductCategory, type ProductInput } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Notice, TextField } from './form';
import { BigButton } from './ui';

/** Bayi ürünü formu: ad en üstte (küçük ekranda kategorilerin altında kalıyordu), formül (isteğe bağlı), kategori. Birim sorulmaz (planda kg / L seçilir). */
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
  const unit = initial?.defaultUnit ?? 'kg';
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
        label={tr.catalog.category}
        options={PRODUCT_CATEGORIES.map((c) => ({ value: c, label: tr.catalog.categories[c] }))}
        value={category}
        onChange={setCategory}
      />
      {(error ?? nameError) ? <Notice kind="error">{error ?? nameError}</Notice> : null}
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
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.navy },
});
