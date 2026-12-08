import { tr } from '@savran/i18n';
import { formatNumberTr } from '@savran/shared';
import { getField, recordVisit, type Field } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Notice, TextField, TextLink } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/**
 * Ziyaret kaydet: tarih-saat = şimdi, ziyaret eden = giriş yapan kişi (sunucuda yazılır).
 * Not isteğe bağlı; "Kaydet" ile biter. Konum alınmaz (KARARLAR: konum yalnız arazide, butonla).
 */
export default function RecordVisit() {
  const { fieldId } = useLocalSearchParams<{ fieldId: string }>();
  const { session, membership } = useMyDealer();
  const [field, setField] = useState<Field | null | undefined>(undefined);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getField(getSupabase(), fieldId)
      .then(setField)
      .catch(() => setField(null));
  }, [fieldId]);

  if (session === undefined || membership === undefined || field === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (!field) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page, padding: sizes.screenPadding, gap: 16 }}>
        <Notice kind="error">{tr.fields.notFound}</Notice>
        <TextLink title={tr.common.back} onPress={() => router.back()} />
      </View>
    );
  }

  const save = async () => {
    setError(null);
    setBusy(true);
    const r = await recordVisit(getSupabase(), { dealerId: membership.dealerId, fieldId: field.id, note });
    setBusy(false);
    if (!r.ok) return setError(tr.visits.errors[r.error]);
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/fields/[id]', params: { id: field.id } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={membership.dealerName}
        title={tr.visits.recordTitle}
        subtitle={[
          field.name,
          field.crop,
          field.areaDecare ? tr.fields.areaShort(formatNumberTr(field.areaDecare)) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      />
      <ScrollView
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        {error ? <Notice kind="error">{error}</Notice> : null}
        <TextField
          label={tr.visits.note}
          placeholder={tr.visits.notePlaceholder}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={2000}
          style={{ minHeight: 110, textAlignVertical: 'top' }}
        />
        <BigButton title={tr.visits.save} hint={tr.visits.recordHint} onPress={save} busy={busy} />
        <TextLink title={tr.common.back} onPress={() => router.back()} />
      </ScrollView>
    </View>
  );
}
