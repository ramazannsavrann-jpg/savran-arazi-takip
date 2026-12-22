import { tr } from '@savran/i18n';
import { createFarmer } from '@savran/supabase-client';
import { Redirect, router } from 'expo-router';
import { FarmerForm } from '@/components/FarmerForm';
import { FormScreen } from '@/components/form';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { goBack } from '@/lib/back';

export default function NewFarmer() {
  const { session, membership } = useMyDealer();
  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;

  return (
    <FormScreen onBack={goBack} label={membership.dealerName} title={tr.farmers.newTitle}>
      <FarmerForm
        dealerId={membership.dealerId}
        country={membership.country}
        onSave={async (input) => {
          const r = await createFarmer(getSupabase(), membership.dealerId, input);
          if (!r.ok) return tr.farmers.errors[r.error];
          router.replace({ pathname: '/farmers/[id]', params: { id: r.farmer.id } });
          return null;
        }}
      />
    </FormScreen>
  );
}
