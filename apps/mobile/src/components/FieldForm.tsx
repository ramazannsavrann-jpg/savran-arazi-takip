import { tr } from '@savran/i18n';
import { CROP_SUGGESTIONS, formatNumberTr, formatTrDate, parseDecare, parseTrDate } from '@savran/shared';
import type { FieldInput } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Notice, TextField } from './form';
import { BigButton } from './ui';

type Initial = Partial<{
  name: string;
  areaDecare: number | null;
  crop: string | null;
  variety: string | null;
  plantedOn: string | null;
  notes: string | null;
}>;

/** Arazi ekle/düzenle: ad, alan (dekar), ekili ürün (hızlı seçim + serbest), çeşit, ekim tarihi, notlar. */
export function FieldForm({
  initial,
  onSave,
}: {
  initial?: Initial;
  onSave: (input: FieldInput) => Promise<string | null>;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [area, setArea] = useState(initial?.areaDecare ? formatNumberTr(initial.areaDecare) : '');
  const [crop, setCrop] = useState(initial?.crop ?? '');
  const [variety, setVariety] = useState(initial?.variety ?? '');
  const [planted, setPlanted] = useState(formatTrDate(initial?.plantedOn));
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errs, setErrs] = useState<{ name?: string; area?: string; planted?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const areaValue = area.trim() ? parseDecare(area) : null;
    const plantedValue = planted.trim() ? parseTrDate(planted) : null;
    const next = {
      name: name.trim() ? undefined : tr.fields.validation.nameRequired,
      area: area.trim() && areaValue === null ? tr.fields.validation.areaInvalid : undefined,
      planted: planted.trim() && plantedValue === null ? tr.fields.validation.dateInvalid : undefined,
    };
    setErrs(next);
    setError(null);
    if (next.name || next.area || next.planted) return;
    setBusy(true);
    const failure = await onSave({
      name,
      areaDecare: areaValue,
      crop,
      variety,
      plantedOn: plantedValue,
      notes,
    });
    setBusy(false);
    if (failure) setError(failure);
  };

  return (
    <View style={{ gap: 18 }}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <TextField
        label={tr.fields.name}
        placeholder={tr.fields.namePlaceholder}
        value={name}
        onChangeText={setName}
        error={errs.name}
      />
      <TextField
        label={tr.fields.area}
        placeholder={tr.fields.areaPlaceholder}
        hint={tr.fields.optional}
        value={area}
        onChangeText={setArea}
        error={errs.area}
        keyboardType="decimal-pad"
        inputMode="decimal"
      />
      <View style={{ gap: 8 }}>
        <Text style={s.label}>{tr.fields.crop}</Text>
        <View style={s.chips}>
          {CROP_SUGGESTIONS.map((c) => {
            const on = crop.trim().toLocaleLowerCase('tr-TR') === c.toLocaleLowerCase('tr-TR');
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setCrop(on ? '' : c)}
                style={[s.chip, on && s.chipOn]}
              >
                <Text style={[s.chipText, on && { color: colors.white }]}>{c}</Text>
              </Pressable>
            );
          })}
        </View>
        {/* "Diğer ürün" yalnız listede olmayan ürün içindir: hızlı seçimdeki ürün buraya tekrar yazılmaz
            (Ramazan, 2026-12-08). Buraya yazmak hızlı seçimi kaldırır. */}
        <TextField
          label={tr.fields.cropOther}
          value={
            CROP_SUGGESTIONS.some(
              (c) => c.toLocaleLowerCase('tr-TR') === crop.trim().toLocaleLowerCase('tr-TR'),
            )
              ? ''
              : crop
          }
          onChangeText={setCrop}
          autoCapitalize="words"
        />
      </View>
      <TextField
        label={tr.fields.variety}
        hint={tr.fields.optional}
        value={variety}
        onChangeText={setVariety}
      />
      <TextField
        label={tr.fields.plantedOn}
        placeholder={tr.fields.datePlaceholder}
        hint={tr.fields.optional}
        value={planted}
        onChangeText={setPlanted}
        error={errs.planted}
        keyboardType="numbers-and-punctuation"
      />
      <TextField
        label={tr.fields.notes}
        hint={tr.fields.optional}
        value={notes}
        onChangeText={setNotes}
        multiline
        style={{ minHeight: 100, paddingTop: 14, textAlignVertical: 'top' }}
      />
      <BigButton title={tr.fields.save} onPress={save} busy={busy} />
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    minHeight: sizes.minTouch,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.navy },
});
