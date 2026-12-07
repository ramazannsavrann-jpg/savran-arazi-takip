import { tr } from '@savran/i18n';
import { parseTrDate } from '@savran/shared';
import { createSeason, getField, type Field } from '@savran/supabase-client';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FormScreen, Notice, TextField, TextLink } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/** Yeni sezon: ad (ör. 2026 Güz), ekili ürün, çeşit, başlangıç tarihi. Eski sezonlar saklanır. */
export default function NewSeason() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [field, setField] = useState<Field | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [crop, setCrop] = useState('');
  const [variety, setVariety] = useState('');
  const [start, setStart] = useState('');
  const [errs, setErrs] = useState<{ name?: string; start?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getField(getSupabase(), id)
      .then((f) => {
        setField(f);
        if (f?.crop) setCrop(f.crop);
      })
      .catch(() => setField(null));
  }, [id]);

  if (session === undefined || membership === undefined || field === undefined) return null;
  if (!session || !membership || !field) return <Redirect href="/" />;

  const save = async () => {
    const startValue = start.trim() ? parseTrDate(start) : null;
    const next = {
      name: name.trim() ? undefined : tr.fields.validation.seasonNameRequired,
      start: start.trim() && !startValue ? tr.fields.validation.dateInvalid : undefined,
    };
    setErrs(next);
    setError(null);
    if (next.name || next.start) return;
    setBusy(true);
    const r = await createSeason(getSupabase(), membership.dealerId, field.id, {
      name,
      crop,
      variety,
      startedOn: startValue,
    });
    setBusy(false);
    if (!r.ok) return setError(tr.fields.errors[r.error]);
    router.back();
  };

  return (
    <FormScreen label={field.name} title={tr.fields.seasonAdd}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <TextField
        label={tr.fields.seasonName}
        placeholder={tr.fields.seasonNamePlaceholder}
        value={name}
        onChangeText={setName}
        error={errs.name}
      />
      <TextField label={tr.fields.crop} value={crop} onChangeText={setCrop} autoCapitalize="words" />
      <TextField
        label={tr.fields.variety}
        hint={tr.fields.optional}
        value={variety}
        onChangeText={setVariety}
      />
      <TextField
        label={tr.fields.seasonStart}
        placeholder={tr.fields.datePlaceholder}
        hint={tr.fields.optional}
        value={start}
        onChangeText={setStart}
        error={errs.start}
        keyboardType="numbers-and-punctuation"
      />
      <BigButton title={tr.fields.save} onPress={save} busy={busy} />
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
