import { tr } from '@savran/i18n';
import { HOME_COUNTRY, isValidPhone, phoneKey } from '@savran/shared';
import { findFarmersByPhone, type FarmerInput } from '@savran/supabase-client';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { getSupabase } from '@/lib/supabase';
import { Notice, TextField } from './form';
import { LeaveGuard } from './LeaveGuard';
import { BigButton } from './ui';

type Props = {
  dealerId: string;
  /** Bayinin ülkesi: telefon kuralı ve yer adları. */
  country: string;
  initial?: FarmerInput;
  /** Düzenlenen çiftçi (mükerrer kontrolünde kendisi sayılmaz). */
  farmerId?: string;
  onSave: (input: FarmerInput) => Promise<string | null>;
};

/** Çiftçi ekle/düzenle formu. Aynı telefonla kayıtlı çiftçi varsa önce uyarır. */
export function FarmerForm({ dealerId, country, initial, farmerId, onSave }: Props) {
  const [form, setForm] = useState<FarmerInput>(
    initial ?? { fullName: '', phone: '', village: '', district: '' },
  );
  const [errs, setErrs] = useState<{ fullName?: string; phone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  const abroad = country !== HOME_COUNTRY;
  const set = (k: keyof FarmerInput) => (v: string) => {
    setForm({ ...form, [k]: v });
    if (k === 'phone') setDuplicate(null);
  };

  const save = async (skipDuplicateCheck = false) => {
    const next = {
      fullName: form.fullName.trim().length >= 2 ? undefined : tr.farmers.validation.nameRequired,
      phone: isValidPhone(form.phone, country)
        ? undefined
        : abroad
          ? tr.dealer.validation.phoneInvalidAbroad
          : tr.farmers.validation.phoneInvalid,
    };
    setErrs(next);
    setError(null);
    if (next.fullName || next.phone) return;
    setBusy(true);
    // Düzenlemede telefon değişmediyse tekrar uyarma (aynı telefonu kullanan aileler).
    const phoneChanged = !initial || phoneKey(initial.phone) !== phoneKey(form.phone);
    if (!skipDuplicateCheck && phoneChanged) {
      const same = await findFarmersByPhone(getSupabase(), dealerId, form.phone, farmerId).catch(() => []);
      if (same.length > 0) {
        setBusy(false);
        setDuplicate(same.map((f) => f.fullName).join(', '));
        return;
      }
    }
    saving.current = true;
    const failure = await onSave({ ...form, country });
    setBusy(false);
    setDuplicate(null);
    if (failure) {
      saving.current = false;
      setError(failure);
    }
  };

  const snapshot = JSON.stringify(form);
  const [first] = useState(snapshot);
  const dirty = snapshot !== first;
  // Uyarı "Kaydet"in hemen üstünde: yukarıda kalınca basan kişi hiçbir şey olmadı sanıyordu (2026-12-22).
  const problem = error ?? errs.fullName ?? errs.phone;

  return (
    <View style={{ gap: 18 }}>
      <LeaveGuard dirty={dirty} saving={saving} />
      <TextField
        label={tr.farmers.fullName}
        value={form.fullName}
        onChangeText={set('fullName')}
        error={errs.fullName}
        autoCapitalize="words"
        autoComplete="name"
      />
      <TextField
        label={tr.farmers.phone}
        value={form.phone}
        onChangeText={set('phone')}
        error={errs.phone}
        placeholder={abroad ? tr.dealer.phonePlaceholderAbroad : tr.farmers.phonePlaceholder}
        keyboardType="phone-pad"
        inputMode="tel"
        autoComplete="tel"
      />
      <TextField
        label={abroad ? tr.dealer.cityAbroad : tr.farmers.village}
        hint={tr.farmers.optional}
        value={form.village}
        onChangeText={set('village')}
        autoCapitalize="words"
      />
      <TextField
        label={abroad ? tr.dealer.districtAbroad : tr.farmers.district}
        hint={tr.farmers.optional}
        value={form.district}
        onChangeText={set('district')}
        autoCapitalize="words"
      />
      {problem ? <Notice kind="error">{problem}</Notice> : null}
      {duplicate ? (
        <View style={{ gap: 12 }}>
          <Notice kind="error">{tr.farmers.duplicate(duplicate)}</Notice>
          <BigButton title={tr.farmers.saveAnyway} onPress={() => save(true)} busy={busy} />
          <BigButton variant="cancel" title={tr.farmers.cancel} onPress={() => setDuplicate(null)} />
        </View>
      ) : (
        <BigButton title={tr.farmers.save} onPress={() => save()} busy={busy} />
      )}
    </View>
  );
}
