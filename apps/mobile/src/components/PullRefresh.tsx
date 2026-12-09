import { colors } from '@savran/theme';
import { useState } from 'react';
import { RefreshControl, type RefreshControlProps } from 'react-native';

/** Aşağı çekip yenile (KARARLAR 56): kısa bir dönme gösterir ve listeyi yeniden yükler. */
export function PullRefresh({
  onRefresh,
  ...rest
}: Omit<RefreshControlProps, 'refreshing' | 'onRefresh'> & { onRefresh: () => void }) {
  const [refreshing, setRefreshing] = useState(false);
  return (
    <RefreshControl
      {...rest}
      refreshing={refreshing}
      colors={[colors.blue]}
      tintColor={colors.blue}
      onRefresh={() => {
        setRefreshing(true);
        onRefresh();
        setTimeout(() => setRefreshing(false), 700);
      }}
    />
  );
}
