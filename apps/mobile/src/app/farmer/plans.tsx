import { tr } from '@savran/i18n';
import { colors, sizes } from '@savran/theme';
import { router } from 'expo-router';
import { View } from 'react-native';
import { TextLink } from '@/components/form';
import { PlanList } from '@/components/PlanList';
import { Body, BigButton, TopBand } from '@/components/ui';
import { useMyDealers } from '@/lib/dealers';
import { InvitationCards } from '@/components/InvitationCards';
import { NotificationsOff } from '@/components/NotificationsOff';
import { useAuth } from '@/lib/auth';

/**
 * Çiftçi → Planlarım: her arazinin en yeni planı (yalnız görüntüleme); aynı arazinin eski planları
 * "Eski planlar"da, iptaller "İptal Edilenler"de (Ramazan, 2026-12-09).
 * Hiç bayisi yoksa en üstte büyük "Bayi kodunu gir".
 */
export default function MyPlans() {
  const dealers = useMyDealers();
  const noDealer = dealers !== null && dealers.length === 0;
  const { chooseRole } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.farmerTabs.plans} />
      {/* Çalışan daveti çiftçi olarak girene de görünür; onaylayınca bayi menüsüne geçer (KARARLAR 73). */}
      <View style={{ paddingHorizontal: sizes.screenPadding, gap: 12 }}>
        <NotificationsOff />
        <InvitationCards
          onAccepted={async () => {
            await chooseRole('dealer');
            router.replace('/');
          }}
        />
      </View>
      {noDealer ? (
        <View style={{ padding: sizes.screenPadding, gap: 16 }}>
          <Body>{tr.link.noDealerHint}</Body>
          <BigButton
            title={tr.link.enterTitle}
            hint={tr.link.enterHint}
            onPress={() => router.push('/baglan')}
          />
        </View>
      ) : (
        <PlanList
          mode="farmer"
          footer={(older) => (
            <View style={{ gap: 4, marginTop: 8 }}>
              {older > 0 ? (
                <TextLink title={tr.plan.mine.older(older)} onPress={() => router.push('/plans/old')} />
              ) : null}
              <TextLink title={tr.plan.cancelled} onPress={() => router.push('/plans/cancelled')} />
            </View>
          )}
        />
      )}
    </View>
  );
}
