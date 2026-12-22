import { tr } from '@savran/i18n';
import { createDealerProduct } from '@savran/supabase-client';
import { Redirect } from 'expo-router';
import { FormScreen } from '@/components/form';
import { ProductForm } from '@/components/ProductForm';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { goBack } from '@/lib/back';

export default function NewProduct() {
  const { session, membership } = useMyDealer();
  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  return (
    <FormScreen
      onBack={goBack}
      label={membership.dealerName}
      title={tr.catalog.ownTitle}
      subtitle={tr.catalog.ownHint}
    >
      <ProductForm
        onSave={async (input) => {
          const r = await createDealerProduct(getSupabase(), membership.dealerId, input);
          if (!r.ok) return tr.catalog.errors[r.error];
          goBack();
          return null;
        }}
      />
    </FormScreen>
  );
}
