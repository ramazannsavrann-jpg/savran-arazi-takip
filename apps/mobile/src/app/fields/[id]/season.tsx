import { tr } from '@savran/i18n';
import { createSeason, getField } from '@savran/supabase-client';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { DateField } from '@/components/DateField';
import { FormScreen, Notice, TextField } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { LoadingScreen } from '@/components/LoadingScreen';
import { useLoad } from '@/lib/load';
import { goBack } from '@/lib/back';

/** Yeni sezon: ad (ör. 2026 Güz), ekili ürün, çeşit, başlangıç tarihi. Eski sezonlar saklanır. */
export default function NewSeason() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const { data: field, failed, reload } = useLoad(() => getField(getSupabase(), id), id);
  const [name, setName] = useState('');
  const [cropText, setCrop] = useState<string | null>(null);
  const crop = cropText ?? field?.crop ?? '';
  const [variety, setVariety] = useState('');
  const [start, setStart] = useState<string | null>(null);
  const [errs, setErrs] = useState<{ name?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (field === undefined)
    return <LoadingScreen title={tr.fields.seasonAdd} failed={failed} onRetry={reload} />;
  if (!field) return <Redirect href="/" />;

  const save = async () => {
    const next = {
      name: name.trim() ? undefined : tr.fields.validation.seasonNameRequired,
    };
    setErrs(next);
    setError(null);
    if (next.name) return;
    setBusy(true);
    const r = await createSeason(getSupabase(), membership.dealerId, field.id, {
      name,
      crop,
      variety,
      startedOn: start,
    });
    setBusy(false);
    if (!r.ok) return setError(tr.fields.errors[r.error]);
    goBack();
  };

  return (
    <FormScreen onBack={goBack} label={field.name} title={tr.fields.seasonAdd}>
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
      <DateField label={tr.fields.seasonStart} hint={tr.fields.optional} value={start} onChange={setStart} />
      <BigButton title={tr.fields.save} onPress={save} busy={busy} />
    </FormScreen>
  );
}
