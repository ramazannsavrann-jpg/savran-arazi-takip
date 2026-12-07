import { tr } from '@savran/i18n';
import { formatNumberTr } from '@savran/shared';
import { getPlanDetail, toDraftStages, type PlanDetail } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Notice } from '@/components/form';
import { PlanEditor } from '@/components/PlanEditor';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/**
 * Planı düzenle: son sürümün içeriğiyle açılır. Son sürüm taslaksa o değişir; gönderilmişse kaydedince
 * yeni sürüm oluşur (eskisi saklanır — veritabanı kilidi).
 */
export default function EditPlan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [plan, setPlan] = useState<PlanDetail | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    getPlanDetail(getSupabase(), id)
      .then((p) => alive && setPlan(p))
      .catch(() => alive && setPlan(null));
    return () => {
      alive = false;
    };
  }, [id]);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (plan === undefined) return null;
  if (!plan || plan.status === 'cancelled') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page, padding: sizes.screenPadding }}>
        <Notice kind="error">{plan ? tr.plan.errors.plan_cancelled : tr.plan.notFound}</Notice>
      </View>
    );
  }
  const latest = plan.versions[0]!;
  const locked = latest.lockedAt !== null;
  const next = locked ? latest.versionNo + 1 : latest.versionNo;
  return (
    <PlanEditor
      dealerId={membership.dealerId}
      label={plan.farmerName ?? membership.dealerName}
      title={tr.plan.editTitle(next)}
      subtitle={[
        plan.fieldName,
        plan.crop,
        plan.areaDecare ? tr.fields.areaShort(formatNumberTr(plan.areaDecare)) : null,
      ]
        .filter(Boolean)
        .join(' · ')}
      notice={locked ? tr.plan.editNewVersion(latest.versionNo, next) : undefined}
      planId={plan.id}
      baseVersionNo={latest.versionNo}
      initialStages={toDraftStages(plan)}
      initialNote={latest.note ?? ''}
    />
  );
}
