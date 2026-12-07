import { tr } from '@savran/i18n';
import { createFarmer } from '@savran/supabase-client';
import { Redirect, router } from 'expo-router';
import { FarmerForm } from '@/components/FarmerForm';
import { FormScreen, TextLink } from '@/components/form';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

export default function NewFarmer() {
  const { session, membership } = useMyDealer();
  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;

  return (
    <FormScreen label={membership.dealerName} title={tr.farmers.newTitle}>
      <FarmerForm
        dealerId={membership.dealerId}
        onSave={async (input) => {
          const r = await createFarmer(getSupabase(), membership.dealerId, input);
          if (!r.ok) return tr.farmers.errors[r.error];
          router.replace({ pathname: '/farmers/[id]', params: { id: r.farmer.id } });
          return null;
        }}
      />
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
