import { tr } from '@savran/i18n';
import { getField, updateField, type Field } from '@savran/supabase-client';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FieldForm } from '@/components/FieldForm';
import { FormScreen, Notice, TextLink } from '@/components/form';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

export default function EditField() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [field, setField] = useState<Field | null | undefined>(undefined);

  useEffect(() => {
    getField(getSupabase(), id)
      .then(setField)
      .catch(() => setField(null));
  }, [id]);

  if (session === undefined || membership === undefined || field === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;

  return (
    <FormScreen label={membership.dealerName} title={tr.fields.editTitle}>
      {field ? (
        <FieldForm
          initial={field}
          onSave={async (input) => {
            const r = await updateField(getSupabase(), field.id, input);
            if (!r.ok) return tr.fields.errors[r.error];
            router.back();
            return null;
          }}
        />
      ) : (
        <Notice kind="error">{tr.fields.notFound}</Notice>
      )}
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
