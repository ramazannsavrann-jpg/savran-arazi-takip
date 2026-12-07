import { tr } from '@savran/i18n';
import { createDealerProduct } from '@savran/supabase-client';
import { Redirect, router } from 'expo-router';
import { FormScreen, TextLink } from '@/components/form';
import { ProductForm } from '@/components/ProductForm';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

export default function NewProduct() {
  const { session, membership } = useMyDealer();
  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  return (
    <FormScreen label={membership.dealerName} title={tr.catalog.ownTitle} subtitle={tr.catalog.ownHint}>
      <ProductForm
        onSave={async (input) => {
          const r = await createDealerProduct(getSupabase(), membership.dealerId, input);
          if (!r.ok) return tr.catalog.errors[r.error];
          router.back();
          return null;
        }}
      />
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
