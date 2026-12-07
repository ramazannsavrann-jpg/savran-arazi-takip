import { tr } from '@savran/i18n';
import { isValidPhone, phoneKey } from '@savran/shared';
import { findFarmersByPhone, type FarmerInput } from '@savran/supabase-client';
import { useState } from 'react';
import { View } from 'react-native';
import { getSupabase } from '@/lib/supabase';
import { Notice, TextField } from './form';
import { BigButton } from './ui';

type Props = {
  dealerId: string;
  initial?: FarmerInput;
  /** Düzenlenen çiftçi (mükerrer kontrolünde kendisi sayılmaz). */
  farmerId?: string;
  onSave: (input: FarmerInput) => Promise<string | null>;
};

/** Çiftçi ekle/düzenle formu. Aynı telefonla kayıtlı çiftçi varsa önce uyarır. */
export function FarmerForm({ dealerId, initial, farmerId, onSave }: Props) {
  const [form, setForm] = useState<FarmerInput>(
    initial ?? { fullName: '', phone: '', village: '', district: '' },
  );
  const [errs, setErrs] = useState<{ fullName?: string; phone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof FarmerInput) => (v: string) => {
    setForm({ ...form, [k]: v });
    if (k === 'phone') setDuplicate(null);
  };

  const save = async (skipDuplicateCheck = false) => {
    const next = {
      fullName: form.fullName.trim().length >= 2 ? undefined : tr.farmers.validation.nameRequired,
      phone: isValidPhone(form.phone) ? undefined : tr.farmers.validation.phoneInvalid,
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
    const failure = await onSave(form);
    setBusy(false);
    setDuplicate(null);
    if (failure) setError(failure);
  };

  return (
    <View style={{ gap: 18 }}>
      {error ? <Notice kind="error">{error}</Notice> : null}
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
        placeholder={tr.farmers.phonePlaceholder}
        keyboardType="phone-pad"
        inputMode="tel"
        autoComplete="tel"
      />
      <TextField
        label={tr.farmers.village}
        hint={tr.farmers.optional}
        value={form.village}
        onChangeText={set('village')}
        autoCapitalize="words"
      />
      <TextField
        label={tr.farmers.district}
        hint={tr.farmers.optional}
        value={form.district}
        onChangeText={set('district')}
        autoCapitalize="words"
      />
      {duplicate ? (
        <View style={{ gap: 12 }}>
          <Notice kind="error">{tr.farmers.duplicate(duplicate)}</Notice>
          <BigButton title={tr.farmers.saveAnyway} onPress={() => save(true)} busy={busy} />
          <BigButton variant="secondary" title={tr.farmers.cancel} onPress={() => setDuplicate(null)} />
        </View>
      ) : (
        <BigButton title={tr.farmers.save} onPress={() => save()} busy={busy} />
      )}
    </View>
  );
}
