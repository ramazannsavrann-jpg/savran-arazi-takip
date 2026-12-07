import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { CatalogList } from '@/components/CatalogList';
import { TextLink } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';

/** Diğer → Gübre kataloğu: merkezi + bayi ürünleri; bayi kendi ürününü ekler/düzenler. */
export default function Catalog() {
  const { session, membership } = useMyDealer();
  const [reloadKey, setReloadKey] = useState(0);
  useFocusEffect(useCallback(() => setReloadKey((n) => n + 1), []));

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership.dealerName} title={tr.catalog.title} />
      <CatalogList
        includeInactive
        reloadKey={reloadKey}
        onSelect={(p) =>
          p.own ? router.push({ pathname: '/catalog/[id]', params: { id: p.id } }) : undefined
        }
        header={
          <View style={{ gap: 6 }}>
            <BigButton
              title={tr.catalog.addOwn}
              hint={tr.catalog.ownHint}
              onPress={() => router.push('/catalog/new')}
            />
            <TextLink title={tr.common.back} onPress={() => router.replace('/dealer/more')} />
          </View>
        }
      />
    </View>
  );
}
