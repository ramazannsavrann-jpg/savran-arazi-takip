import { tr } from '@savran/i18n';
import {
  cleanSeasonName,
  formatMoney,
  formatNumberTr,
  formatTrDate,
  isSeasonActive,
  needsSeasonQuestion,
  parseCommissionPct,
  parseSaleNumber,
  saleAmounts,
  SALE_CHANNELS,
  defaultSaleUnit,
  saleUnits,
  suggestNextSeasonName,
  type SaleChannel,
  type SaleUnit,
} from '@savran/shared';
import {
  createSale,
  createSaleSeason,
  updateSale,
  updateSaleSeason,
  type SaleInput,
  type SaleSeason,
} from '@savran/supabase-client';
import { colors, fontFamily } from '@savran/theme';
import { Redirect, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip, Chips } from '@/components/Chip';
import { DateField } from '@/components/DateField';
import { FormScreen, Notice, TextField } from '@/components/form';
import { OfflineNote } from '@/components/OfflineNote';
import { Text } from '@/components/Text';
import { BigButton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { deviceCurrency } from '@/lib/device-region';
import { useOnline } from '@/lib/online';
import { loadSaleDefaults, localToday, saveSaleDefaults, useMySales } from '@/lib/sales';
import { getSupabase } from '@/lib/supabase';
import { goBack } from '@/lib/back';

type Step = 'form' | 'ask' | 'extend' | 'new';

/**
 * Satış ekle / düzenle (ISTEKLER 32). Ürün sezonu, birim, satış şekli ve komisyon oranı son kullanılandan hazır gelir.
 * Satış TARİHİ sezonun bitişinden sonraysa (yalnız yeni satışta) "Eski sezona mı, yeni sezona mı?" sorulur:
 * Eski → yazılır (sonraki satışta yine sorulur) · Bitiş tarihini uzat · Yeni → yeni sezon adı (öneri) + bitiş tarihi.
 */
export default function SaleForm() {
  const params = useLocalSearchParams<{ id?: string; season?: string }>();
  const { session } = useAuth();
  const { data } = useMySales();
  const online = useOnline();
  const editing = params.id ? data?.sales.find((x) => x.id === params.id) : undefined;

  const [ready, setReady] = useState(false);
  const [seasonId, setSeasonId] = useState<string | null>(null);
  const [soldOn, setSoldOn] = useState<string | null>(localToday());
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<SaleUnit>(defaultSaleUnit());
  const [price, setPrice] = useState('');
  const [channel, setChannel] = useState<SaleChannel>('broker');
  const [pct, setPct] = useState('');
  const [errs, setErrs] = useState<Partial<Record<'season' | 'date' | 'quantity' | 'price' | 'pct', string>>>(
    {},
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<Step>('form');
  const [saved, setSaved] = useState(false);
  const back = () => {
    if (step === 'form') return goBack();
    setError(null);
    setStep(step === 'ask' ? 'form' : 'ask');
  };
  // Telefonun geri tuşu ve iPhone'da kaydırarak geri: soru adımlarında satıştan çıkmaz, bir adım geri gider.
  usePreventRemove(step !== 'form' && !saved, back);
  useEffect(() => {
    if (saved) goBack();
  }, [saved]);
  const [newEnd, setNewEnd] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  // Başlangıç değerleri: düzenlemede kaydın kendisi (render sırasında bir kez); yenide parametre / son kullanılanlar.
  if (!ready && params.id && editing) {
    setSeasonId(editing.seasonId);
    setSoldOn(editing.soldOn);
    setQuantity(formatNumberTr(editing.quantity));
    setUnit(editing.unit);
    setPrice(formatNumberTr(editing.unitPrice));
    setChannel(editing.channel);
    setPct(editing.channel === 'broker' ? formatNumberTr(editing.commissionPct) : '');
    setReady(true);
  }
  useEffect(() => {
    if (ready || !data || params.id) return;
    let alive = true;
    void loadSaleDefaults().then((d) => {
      if (!alive) return;
      const has = (sid?: string) => !!sid && data.seasons.some((x) => x.id === sid);
      const today = localToday();
      const firstActive = data.seasons.find((x) => isSeasonActive(x.endsOn, today))?.id;
      setSeasonId(
        (has(params.season) ? params.season : undefined) ??
          (has(d.seasonId) ? d.seasonId : undefined) ??
          firstActive ??
          data.seasons[0]?.id ??
          null,
      );
      setUnit(defaultSaleUnit(d.unit));
      if (d.channel) setChannel(d.channel);
      if (d.commissionPct !== undefined) setPct(formatNumberTr(d.commissionPct));
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [ready, data, params.id, params.season]);

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (params.id && data && !editing) return <Redirect href="/sales" />;
  if (data && data.seasons.length === 0) return <Redirect href="/sales/season" />;

  const season = data?.seasons.find((x) => x.id === seasonId);
  const q = parseSaleNumber(quantity);
  const p = parseSaleNumber(price, { allowZero: true });
  const c = channel === 'direct' ? 0 : parseCommissionPct(pct);
  const preview =
    season && q !== null && p !== null && c !== null
      ? saleAmounts({ quantity: q, unitPrice: p, channel, commissionPct: c })
      : null;
  const money = (n: number) => formatMoney(n, season?.currency ?? deviceCurrency());

  const validate = (): SaleInput | null => {
    const next = {
      season: season ? undefined : tr.sales.validation.season,
      date: soldOn ? undefined : tr.sales.validation.date,
      quantity: q === null ? tr.sales.validation.quantity : undefined,
      price: p === null ? tr.sales.validation.unitPrice : undefined,
      pct: c === null ? tr.sales.validation.commission : undefined,
    };
    setErrs(next);
    setError(null);
    if (!season || !soldOn || q === null || p === null || c === null) return null;
    return { seasonId: season.id, soldOn, quantity: q, unit, unitPrice: p, channel, commissionPct: c };
  };

  const write = async (input: SaleInput) => {
    setBusy(true);
    const r = editing
      ? await updateSale(getSupabase(), editing.id, input)
      : await createSale(getSupabase(), input);
    setBusy(false);
    if (!r.ok) {
      setStep('form');
      return setError(tr.sales.errors[r.error]);
    }
    await saveSaleDefaults({
      seasonId: input.seasonId,
      unit: input.unit,
      channel: input.channel,
      ...(input.channel === 'broker' ? { commissionPct: input.commissionPct } : null),
    });
    setSaved(true); // ekran aşağıdaki etkide kapanır
  };

  const save = () => {
    const input = validate();
    if (!input || !season) return;
    if (!editing && needsSeasonQuestion(input.soldOn, season.endsOn)) {
      setNewName(suggestNextSeasonName(season.name));
      setNewEnd(null);
      setStep('ask');
      return;
    }
    void write(input);
  };

  const extendAndWrite = async () => {
    const input = validate();
    if (!input || !season) return;
    if (!newEnd || newEnd < input.soldOn) return setError(tr.sales.validation.extendEnd);
    setBusy(true);
    const r = await updateSaleSeason(getSupabase(), season.id, { endsOn: newEnd });
    setBusy(false);
    if (!r.ok) return setError(tr.sales.errors[r.error]);
    await write(input);
  };

  const newSeasonAndWrite = async () => {
    const input = validate();
    if (!input || !season) return;
    const name = cleanSeasonName(newName);
    if (!name) return setError(tr.sales.validation.seasonName);
    if (!newEnd) return setError(tr.sales.validation.seasonEnd);
    if (newEnd < input.soldOn) return setError(tr.sales.validation.extendEnd);
    setBusy(true);
    const r = await createSaleSeason(getSupabase(), { name, endsOn: newEnd, currency: season.currency });
    setBusy(false);
    if (!r.ok) return setError(tr.sales.errors[r.error]);
    await write({ ...input, seasonId: r.season.id });
  };

  if (step !== 'form' && season && soldOn) {
    return (
      <FormScreen onBack={back} label={tr.sales.title} title={tr.sales.endedQuestionTitle}>
        {error ? <Notice kind="error">{error}</Notice> : null}
        {step === 'ask' ? (
          <>
            <Text style={s.text}>{tr.sales.endedQuestionText(season.name, formatTrDate(season.endsOn))}</Text>
            <BigButton title={tr.sales.toOldSeason} onPress={() => input0(validate, write)} busy={busy} />
            <BigButton
              variant="secondary"
              title={tr.sales.toNewSeason}
              onPress={() => {
                setError(null);
                setStep('new');
              }}
            />
            <BigButton
              variant="secondary"
              title={tr.sales.extendEnd}
              onPress={() => {
                setError(null);
                setNewEnd(soldOn);
                setStep('extend');
              }}
            />
          </>
        ) : step === 'extend' ? (
          <>
            <DateField label={tr.sales.extendTitle} value={newEnd} onChange={setNewEnd} />
            <BigButton title={tr.sales.save} onPress={extendAndWrite} busy={busy} disabled={!online} />
          </>
        ) : (
          <>
            <Text style={s.text}>{tr.sales.newSeasonText}</Text>
            <TextField
              label={tr.sales.seasonName}
              value={newName}
              onChangeText={setNewName}
              maxLength={80}
              autoCapitalize="sentences"
            />
            <DateField
              label={tr.sales.seasonEnd}
              hint={tr.sales.seasonEndHint}
              value={newEnd}
              onChange={setNewEnd}
            />
            <BigButton title={tr.sales.save} onPress={newSeasonAndWrite} busy={busy} disabled={!online} />
          </>
        )}
        <OfflineNote online={online} />
        <BigButton variant="cancel" title={tr.common.cancel} onPress={back} disabled={busy} />
      </FormScreen>
    );
  }

  const seasons = sortSeasons(data?.seasons ?? []);
  return (
    <FormScreen onBack={goBack} label={tr.sales.title} title={editing ? tr.sales.editSale : tr.sales.addSale}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <View style={{ gap: 8 }}>
        <Text style={s.label}>{tr.sales.season}</Text>
        <Chips style={{ alignSelf: 'stretch' }}>
          {seasons.map((x) => (
            <Chip key={x.id} label={x.name} on={x.id === seasonId} onPress={() => setSeasonId(x.id)} />
          ))}
        </Chips>
        {errs.season ? <Text style={s.err}>{errs.season}</Text> : null}
      </View>
      <DateField label={tr.sales.date} value={soldOn} onChange={setSoldOn} />
      {errs.date ? <Text style={s.err}>{errs.date}</Text> : null}
      <TextField
        label={tr.sales.quantity}
        value={quantity}
        onChangeText={setQuantity}
        error={errs.quantity}
        keyboardType="decimal-pad"
        inputMode="decimal"
      />
      <View style={{ gap: 8 }}>
        <Text style={s.label}>{tr.sales.unit}</Text>
        <Chips>
          {saleUnits(editing?.unit).map((u) => (
            <Chip key={u} label={tr.sales.units[u]} on={unit === u} onPress={() => setUnit(u)} />
          ))}
        </Chips>
      </View>
      <TextField
        label={tr.sales.unitPriceOf(tr.sales.units[unit])}
        value={price}
        onChangeText={setPrice}
        error={errs.price}
        keyboardType="decimal-pad"
        inputMode="decimal"
      />
      <View style={{ gap: 8 }}>
        <Text style={s.label}>{tr.sales.channel}</Text>
        <Chips>
          {SALE_CHANNELS.map((ch) => (
            <Chip key={ch} label={tr.sales.channels[ch]} on={channel === ch} onPress={() => setChannel(ch)} />
          ))}
        </Chips>
      </View>
      {channel === 'broker' ? (
        <TextField
          label={tr.sales.commission}
          hint={tr.sales.commissionHint}
          value={pct}
          onChangeText={setPct}
          error={errs.pct}
          keyboardType="decimal-pad"
          inputMode="decimal"
        />
      ) : null}
      {preview ? (
        <Notice kind="info">
          {tr.sales.preview(money(preview.gross), money(preview.commission), money(preview.net))}
        </Notice>
      ) : null}
      <BigButton title={tr.sales.save} onPress={save} busy={busy} disabled={!online || !ready} />
      <OfflineNote online={online} />
    </FormScreen>
  );
}

/** "Eski sezona yaz": formdaki bilgiyle olduğu gibi kaydet. */
function input0(validate: () => SaleInput | null, write: (i: SaleInput) => Promise<void>) {
  const i = validate();
  if (i) void write(i);
}

/** Devam edenler (bitişi yakın olan önce), sonra geçmiş sezonlar. */
function sortSeasons(list: SaleSeason[]): SaleSeason[] {
  const today = localToday();
  const active = list
    .filter((x) => isSeasonActive(x.endsOn, today))
    .sort((a, b) => a.endsOn.localeCompare(b.endsOn));
  const past = list.filter((x) => !isSeasonActive(x.endsOn, today));
  return [...active, ...past];
}

const s = StyleSheet.create({
  label: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
  text: { fontFamily, fontSize: 18, lineHeight: 26, color: colors.text },
  err: { fontFamily, fontSize: 16, fontWeight: '600', color: '#B42318' },
});
