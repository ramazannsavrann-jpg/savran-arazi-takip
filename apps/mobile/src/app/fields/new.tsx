import { tr } from '@savran/i18n';
import { createField, getFarmer, type Farmer } from '@savran/supabase-client';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FieldForm } from '@/components/FieldForm';
import { FormScreen, TextLink } from '@/components/form';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

export default function NewField() {
  const { farmerId } = useLocalSearchParams<{ farmerId: string }>();
  const { session, membership } = useMyDealer();
  const [farmer, setFarmer] = useState<Farmer | null | undefined>(undefined);

  useEffect(() => {
    if (!farmerId) return;
    getFarmer(getSupabase(), farmerId)
      .then(setFarmer)
      .catch(() => setFarmer(null));
  }, [farmerId]);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership || !farmerId) return <Redirect href="/" />;

  return (
    <FormScreen label={farmer?.fullName ?? membership.dealerName} title={tr.fields.newTitle}>
      <FieldForm
        onSave={async (input) => {
          const r = await createField(getSupabase(), membership.dealerId, farmerId, input);
          if (!r.ok) return tr.fields.errors[r.error];
          router.replace({ pathname: '/fields/[id]', params: { id: r.field.id } });
          return null;
        }}
      />
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
