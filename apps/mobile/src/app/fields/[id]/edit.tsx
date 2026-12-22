import { tr } from '@savran/i18n';
import { getField, updateField } from '@savran/supabase-client';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { FieldForm } from '@/components/FieldForm';
import { FormScreen, Notice } from '@/components/form';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { LoadingScreen } from '@/components/LoadingScreen';
import { useLoad } from '@/lib/load';
import { goBack } from '@/lib/back';

export default function EditField() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const { data: field, failed, reload } = useLoad(() => getField(getSupabase(), id), id);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (field === undefined)
    return (
      <LoadingScreen
        title={tr.fields.editTitle}
        label={membership.dealerName}
        failed={failed}
        onRetry={reload}
      />
    );

  return (
    <FormScreen onBack={goBack} label={membership.dealerName} title={tr.fields.editTitle}>
      {field ? (
        <FieldForm
          initial={field}
          onSave={async (input) => {
            const r = await updateField(getSupabase(), field.id, input);
            if (!r.ok) return tr.fields.errors[r.error];
            goBack();
            return null;
          }}
        />
      ) : (
        <Notice kind="error">{tr.fields.notFound}</Notice>
      )}
    </FormScreen>
  );
}
