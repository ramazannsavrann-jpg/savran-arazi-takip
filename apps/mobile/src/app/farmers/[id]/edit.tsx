import { tr } from '@savran/i18n';
import { getFarmer, updateFarmer } from '@savran/supabase-client';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { FarmerForm } from '@/components/FarmerForm';
import { FormScreen, Notice } from '@/components/form';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { LoadingScreen } from '@/components/LoadingScreen';
import { useLoad } from '@/lib/load';
import { goBack } from '@/lib/back';

export default function EditFarmer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const { data: farmer, failed, reload } = useLoad(() => getFarmer(getSupabase(), id), id);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (farmer === undefined)
    return (
      <LoadingScreen
        title={tr.farmers.editTitle}
        label={membership.dealerName}
        failed={failed}
        onRetry={reload}
      />
    );

  return (
    <FormScreen onBack={goBack} label={membership.dealerName} title={tr.farmers.editTitle}>
      {farmer ? (
        <FarmerForm
          dealerId={membership.dealerId}
          country={membership.country}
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
            goBack();
            return null;
          }}
        />
      ) : (
        <Notice kind="error">{tr.farmers.notFound}</Notice>
      )}
    </FormScreen>
  );
}
