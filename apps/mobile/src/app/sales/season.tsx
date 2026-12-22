import { tr } from '@savran/i18n';
import { cleanSeasonName } from '@savran/shared';
import { createSaleSeason, deleteSaleSeason, updateSaleSeason } from '@savran/supabase-client';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { DateField } from '@/components/DateField';
import { FormScreen, Notice, TextField } from '@/components/form';
import { OfflineNote } from '@/components/OfflineNote';
import { ConfirmDialog } from '@/components/Overlay';
import { BigButton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { deviceCurrency } from '@/lib/device-region';
import { useOnline } from '@/lib/online';
import { saveSaleDefaults, useMySales } from '@/lib/sales';
import { getSupabase } from '@/lib/supabase';
import { goBack } from '@/lib/back';

/** "+ Ürün sezonu ekle" / sezonu düzenle (ISTEKLER 32): serbest ad + bitiş tarihi. Para birimi telefonun ülkesinden. */
export default function SeasonForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useAuth();
  const { data } = useMySales();
  const online = useOnline();
  const existing = id ? data?.seasons.find((x) => x.id === id) : undefined;
  const [name, setName] = useState('');
  const [endsOn, setEndsOn] = useState<string | null>(null);
  const [filled, setFilled] = useState(!id);
  const [errs, setErrs] = useState<{ name?: string; end?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Düzenlemede kayıt gelince kutular bir kez doldurulur (render sırasında; efekt zinciri olmasın).
  if (existing && !filled) {
    setName(existing.name);
    setEndsOn(existing.endsOn);
    setFilled(true);
  }

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (id && data && !existing) return <Redirect href="/sales" />;

  const save = async () => {
    const clean = cleanSeasonName(name);
    const next = {
      name: clean ? undefined : tr.sales.validation.seasonName,
      end: endsOn ? undefined : tr.sales.validation.seasonEnd,
    };
    setErrs(next);
    setError(null);
    if (!clean || !endsOn) return;
    setBusy(true);
    const r = existing
      ? await updateSaleSeason(getSupabase(), existing.id, { name: clean, endsOn })
      : await createSaleSeason(getSupabase(), { name: clean, endsOn, currency: deviceCurrency() });
    setBusy(false);
    if (!r.ok) return setError(tr.sales.errors[r.error]);
    if ('season' in r) await saveSaleDefaults({ seasonId: r.season.id });
    goBack();
  };

  const remove = async () => {
    if (!existing) return;
    setBusy(true);
    const r = await deleteSaleSeason(getSupabase(), existing.id);
    setBusy(false);
    setConfirmDelete(false);
    if (!r.ok) return setError(tr.sales.errors[r.error]);
    router.dismissTo('/sales');
  };

  return (
    <FormScreen
      onBack={goBack}
      label={tr.sales.title}
      title={existing ? tr.sales.seasonEdit : tr.sales.seasonNew}
    >
      {error ? <Notice kind="error">{error}</Notice> : null}
      {errs.end ? <Notice kind="error">{errs.end}</Notice> : null}
      <TextField
        label={tr.sales.seasonName}
        placeholder={tr.sales.seasonNamePlaceholder}
        hint={tr.sales.seasonNameHint}
        value={name}
        onChangeText={setName}
        error={errs.name}
        maxLength={80}
        autoCapitalize="sentences"
      />
      <DateField
        label={tr.sales.seasonEnd}
        hint={tr.sales.seasonEndHint}
        value={endsOn}
        onChange={setEndsOn}
      />
      <BigButton title={tr.sales.seasonSave} onPress={save} busy={busy} disabled={!online} />
      <OfflineNote online={online} />
      {existing ? (
        <BigButton
          variant="cancel"
          title={tr.sales.seasonDelete}
          onPress={() => setConfirmDelete(true)}
          disabled={!online}
        />
      ) : null}
      <ConfirmDialog
        visible={confirmDelete}
        title={tr.sales.seasonDeleteTitle}
        text={tr.sales.seasonDeleteText}
        confirm={tr.sales.seasonDelete}
        cancel={tr.common.cancel}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </FormScreen>
  );
}
