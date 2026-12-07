import { tr } from '@savran/i18n';
import { listProducts, updateDealerProduct, type Product } from '@savran/supabase-client';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FormScreen, Notice, TextLink } from '@/components/form';
import { ProductForm } from '@/components/ProductForm';
import { BigButton } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/** Bayi ürününü düzenle / listeden kaldır (silinmez; eski planlar etkilenmez) / geri al. */
export default function EditProduct() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [product, setProduct] = useState<Product | null | undefined>(undefined);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    listProducts(getSupabase(), { includeInactive: true })
      .then((list) => setProduct(list.find((p) => p.id === id && p.own) ?? null))
      .catch(() => setProduct(null));
  }, [id]);

  if (session === undefined || membership === undefined || product === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (!product) return <Redirect href="/catalog" />;

  const toggle = async () => {
    const r = await updateDealerProduct(getSupabase(), product.id, { isActive: !product.isActive });
    if (!r.ok) return setMessage({ kind: 'error', text: tr.catalog.errors[r.error] });
    setProduct({ ...product, isActive: !product.isActive });
    setMessage({ kind: 'info', text: product.isActive ? tr.catalog.removed : tr.catalog.restored });
  };

  return (
    <FormScreen label={membership.dealerName} title={tr.catalog.ownTitle}>
      {message ? <Notice kind={message.kind}>{message.text}</Notice> : null}
      <ProductForm
        initial={{
          category: product.category,
          displayName: product.displayName,
          formula: product.formula ?? '',
          defaultUnit: product.defaultUnit,
        }}
        onSave={async (input) => {
          const r = await updateDealerProduct(getSupabase(), product.id, input);
          if (!r.ok) return tr.catalog.errors[r.error];
          setMessage({ kind: 'info', text: tr.catalog.saved });
          return null;
        }}
      />
      <BigButton
        variant="secondary"
        title={product.isActive ? tr.catalog.remove : tr.catalog.restore}
        onPress={toggle}
      />
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
