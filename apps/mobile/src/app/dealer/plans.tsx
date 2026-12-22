import { tr } from '@savran/i18n';
import { colors } from '@savran/theme';
import { View } from 'react-native';
import { DealerSummaryBottom, DealerSummaryTop, useDealerSummary } from '@/components/DealerSummary';
import { PlanList } from '@/components/PlanList';
import { TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';

/**
 * Bayinin açılış ekranı: Gübreleme Planlaması (Ramazan, 2026-12-09 — KARARLAR 55). Üstte "Yeni gübreleme planı"
 * ve bugünün sayıları (dokununca liste), çalışanlar · bugün; ortada planlar (Bugün · Dün · Tarih aralığı + çiftçi
 * araması; sahip + tüm çalışanlar görür, iptaller yok); altta çiftçi / uygulamada / gidilmeyen arazi.
 */
export default function Plans() {
  const { membership } = useMyDealer();
  const summary = useDealerSummary(membership?.dealerId);
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership?.dealerName ?? tr.appName} title={tr.plan.title} />
      {membership ? (
        <PlanList
          mode="dealer"
          dealerId={membership.dealerId}
          header={<DealerSummaryTop data={summary} />}
          footer={<DealerSummaryBottom data={summary} />}
        />
      ) : null}
    </View>
  );
}
