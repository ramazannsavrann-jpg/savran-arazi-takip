import { tr } from '@savran/i18n';
import { formatAreaNumber } from '@savran/shared';
import { getPlanDetail, toDraftStages, type PlanDetail } from '@savran/supabase-client';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { PlanEditor } from '@/components/PlanEditor';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { LoadingScreen, MessageScreen } from '@/components/LoadingScreen';
import { useRetryWhile } from '@/lib/retry';

/**
 * Planı düzenle: son sürümün içeriğiyle açılır. Son sürüm taslaksa o değişir; gönderilmişse kaydedince
 * yeni sürüm oluşur (eskisi saklanır — veritabanı kilidi).
 */
export default function EditPlan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  // Düzenleme açıkken arkada tazelenmez: yazılanlar ilk gelen sürüme göre kalır.
  const [plan, setPlan] = useState<PlanDetail | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  useRetryWhile(failed && plan === undefined, retry);

  useEffect(() => {
    let alive = true;
    getPlanDetail(getSupabase(), id)
      .then((p) => alive && setPlan(p))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  if (session === undefined || membership === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;
  if (plan === undefined) return <LoadingScreen title={tr.plan.editTitle} failed={failed} onRetry={retry} />;
  if (!plan || plan.status === 'cancelled') {
    return (
      <MessageScreen
        title={tr.plan.editTitle}
        text={plan ? tr.plan.errors.plan_cancelled : tr.plan.notFound}
      />
    );
  }
  const latest = plan.versions[0]!;
  const locked = latest.lockedAt !== null;
  return (
    <PlanEditor
      dealerId={membership.dealerId}
      label={plan.farmerId ? (plan.farmerName ?? membership.dealerName) : tr.plan.guest.option}
      title={tr.plan.editTitle}
      subtitle={[
        plan.fieldName,
        plan.crop,
        plan.areaDecare ? tr.fields.areaShort(formatAreaNumber(plan.areaDecare)) : null,
      ]
        .filter(Boolean)
        .join(' · ')}
      notice={locked ? tr.plan.editNewVersion : undefined}
      planId={plan.id}
      baseVersionNo={latest.versionNo}
      guest={plan.farmerId ? undefined : { name: plan.farmerName ?? '', crop: plan.crop ?? '' }}
      initialStages={toDraftStages(plan)}
      initialNote={latest.note ?? ''}
    />
  );
}
