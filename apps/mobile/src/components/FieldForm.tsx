import { tr } from '@savran/i18n';
import {
  CROP_SUGGESTIONS,
  formatNumberTr,
  joinCrops,
  MAX_CROP_TEXT,
  parseDecare,
  splitCrops,
} from '@savran/shared';
import type { FieldInput } from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { DateField } from './DateField';
import { Notice, TextField } from './form';
import { LeaveGuard } from './LeaveGuard';
import { BigButton } from './ui';

type Initial = Partial<{
  name: string;
  areaDecare: number | null;
  crop: string | null;
  variety: string | null;
  plantedOn: string | null;
  notes: string | null;
}>;

/**
 * Arazi ekle/düzenle: ad, alan (dekar), ekili ürün (hızlı seçim + serbest; istediği kadar ürün, ISTEKLER 28, 36), çeşit,
 * ekim tarihi, notlar. Ürün başına ayrı dekar yok.
 */
export function FieldForm({
  initial,
  onSave,
}: {
  initial?: Initial;
  onSave: (input: FieldInput) => Promise<string | null>;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [area, setArea] = useState(initial?.areaDecare ? formatNumberTr(initial.areaDecare) : '');
  const initialCrops = splitCrops(initial?.crop);
  const isSuggestion = (c: string) =>
    CROP_SUGGESTIONS.some((x) => x.toLocaleLowerCase('tr-TR') === c.toLocaleLowerCase('tr-TR'));
  // Hızlı seçimdeki ürünler düğmeyle, listede olmayanlar "Diğer ürün" kutusunda (virgülle) durur.
  const [picked, setPicked] = useState<string[]>(
    initialCrops
      .filter(isSuggestion)
      .map((c) =>
        CROP_SUGGESTIONS.find((x) => x.toLocaleLowerCase('tr-TR') === c.toLocaleLowerCase('tr-TR'))!,
      ),
  );
  const [other, setOther] = useState(initialCrops.filter((c) => !isSuggestion(c)).join(', '));
  const [variety, setVariety] = useState(initial?.variety ?? '');
  const [planted, setPlanted] = useState<string | null>(initial?.plantedOn ?? null);
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errs, setErrs] = useState<{ name?: string; area?: string; crop?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  const allCrops = splitCrops([...picked, other].join(','));
  const save = async () => {
    const areaValue = area.trim() ? parseDecare(area) : null;
    const next = {
      name: name.trim() ? undefined : tr.fields.validation.nameRequired,
      area: area.trim() && areaValue === null ? tr.fields.validation.areaInvalid : undefined,
      crop: joinCrops(allCrops).length > MAX_CROP_TEXT ? tr.fields.validation.cropsTooLong : undefined,
    };
    setErrs(next);
    setError(null);
    if (next.name || next.area || next.crop) return;
    setBusy(true);
    saving.current = true;
    const failure = await onSave({
      name,
      areaDecare: areaValue,
      crop: joinCrops(allCrops),
      variety,
      plantedOn: planted,
      notes,
    });
    setBusy(false);
    if (failure) {
      saving.current = false;
      setError(failure);
    }
  };

  const snapshot = JSON.stringify([name, area, picked, other, variety, planted, notes]);
  const [first] = useState(snapshot);
  const dirty = snapshot !== first;
  // Uyarı "Kaydet"in hemen üstünde: yukarıda kalınca basan kişi hiçbir şey olmadı sanıyordu (2026-12-22).
  const problem = error ?? errs.name ?? errs.area ?? errs.crop;

  return (
    <View style={{ gap: 18 }}>
      <LeaveGuard dirty={dirty} saving={saving} />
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
        <Text style={s.hint}>{tr.fields.cropMultiHint}</Text>
        <View style={s.chips}>
          {CROP_SUGGESTIONS.map((c) => {
            const on = picked.includes(c);
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setPicked(on ? picked.filter((x) => x !== c) : [...picked, c])}
                style={[s.chip, on && s.chipOn]}
              >
                <Text style={[s.chipText, on && { color: colors.white }]}>{on ? `✓ ${c}` : c}</Text>
              </Pressable>
            );
          })}
        </View>
        {/* "Diğer ürün" yalnız listede olmayan ürün içindir (Ramazan, 2026-12-08); birden çoksa virgülle. */}
        <TextField
          label={tr.fields.cropOther}
          hint={tr.fields.cropOtherHint}
          value={other}
          onChangeText={setOther}
          error={errs.crop}
          autoCapitalize="words"
        />
      </View>
      <TextField
        label={tr.fields.variety}
        hint={tr.fields.optional}
        value={variety}
        onChangeText={setVariety}
      />
      <DateField
        label={tr.fields.plantedOn}
        hint={tr.fields.optional}
        value={planted}
        onChange={setPlanted}
      />
      <TextField
        label={tr.fields.notes}
        hint={tr.fields.optional}
        value={notes}
        onChangeText={setNotes}
        multiline
        style={{ minHeight: 100, paddingTop: 14, textAlignVertical: 'top' }}
      />
      {problem ? <Notice kind="error">{problem}</Notice> : null}
      <BigButton title={tr.fields.save} onPress={save} busy={busy} />
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  hint: { fontFamily, fontSize: 16, color: colors.textSecondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    minHeight: sizes.minTouch,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.navy },
});
