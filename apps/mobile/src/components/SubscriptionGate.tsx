import { isSubscriptionReadOnly } from '@savran/shared';
import { router, useGlobalSearchParams, usePathname, type Href } from 'expo-router';
import { useEffect } from 'react';
import { useDealerStatus } from '@/lib/dealer-status';
import { isWritePath, returnPath } from '@/lib/write-paths';

/**
 * Abonelik yokken yazma ekranlarının hepsi (yeni plan, çiftçi/arazi ekle, düzenle…) doğrudan Abonelik ekranına gider;
 * abone olunca kaldığı yere döner (KARARLAR 90). Yetkinin asıl denetimi sunucuda (RLS).
 */
export function SubscriptionGate() {
  const path = usePathname();
  const params = useGlobalSearchParams();
  const { subscription } = useDealerStatus();
  const blocked = isSubscriptionReadOnly(subscription) && isWritePath(path);
  const returnTo = blocked ? returnPath(path, params) : null;
  useEffect(() => {
    if (returnTo) router.replace({ pathname: '/dealer-subscription', params: { returnTo } } as Href);
  }, [returnTo]);
  return null;
}
