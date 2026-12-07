import { tr } from '@savran/i18n';
import type { AppRole } from '@savran/shared';
import { colors } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { BigButton, TopBand } from '@/components/ui';
import { loadRole, saveRole } from '@/lib/role-storage';

const HOME: Record<AppRole, '/dealer/plans' | '/farmer/plans'> = {
  dealer: '/dealer/plans',
  farmer: '/farmer/plans',
};

/** Açılış: "Bayi girişi" / "Çiftçi girişi". Seçim cihazda hatırlanır. */
export default function RoleSelect() {
  const [role, setRole] = useState<AppRole | null | undefined>(undefined);

  useEffect(() => {
    loadRole()
      .then(setRole)
      .catch(() => setRole(null));
  }, []);

  if (role === undefined) return null;
  if (role) return <Redirect href={HOME[role]} />;

  const choose = async (r: AppRole) => {
    await saveRole(r);
    router.replace(HOME[r]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.roleSelect.title} subtitle={tr.roleSelect.subtitle} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <BigButton
          title={tr.roleSelect.dealer}
          hint={tr.roleSelect.dealerHint}
          onPress={() => choose('dealer')}
        />
        <BigButton
          variant="secondary"
          title={tr.roleSelect.farmer}
          hint={tr.roleSelect.farmerHint}
          onPress={() => choose('farmer')}
        />
      </ScrollView>
    </View>
  );
}
