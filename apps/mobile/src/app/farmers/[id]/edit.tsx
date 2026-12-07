import { tr } from '@savran/i18n';
import { getFarmer, updateFarmer, type Farmer } from '@savran/supabase-client';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FarmerForm } from '@/components/FarmerForm';
import { FormScreen, Notice, TextLink } from '@/components/form';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

export default function EditFarmer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [farmer, setFarmer] = useState<Farmer | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    getFarmer(getSupabase(), id)
      .then((f) => alive && setFarmer(f))
      .catch(() => alive && setFarmer(null));
    return () => {
      alive = false;
    };
  }, [id]);

  if (session === undefined || membership === undefined || farmer === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;

  return (
    <FormScreen label={membership.dealerName} title={tr.farmers.editTitle}>
      {farmer ? (
        <FarmerForm
          dealerId={membership.dealerId}
          farmerId={farmer.id}
          initial={{
            fullName: farmer.fullName,
            phone: farmer.phone,
            village: farmer.village ?? '',
            district: farmer.district ?? '',
          }}
          onSave={async (input) => {
            const r = await updateFarmer(getSupabase(), farmer.id, input);
            if (!r.ok) return tr.farmers.errors[r.error];
            router.back();
            return null;
          }}
        />
      ) : (
        <Notice kind="error">{tr.farmers.notFound}</Notice>
      )}
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
