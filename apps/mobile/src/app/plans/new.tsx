import { tr } from '@savran/i18n';
import { formatAreaNumber, formatTrDateOfTimestamp } from '@savran/shared';
import {
  getFarmer,
  getField,
  getPlanDetail,
  toDraftStages,
  type Farmer,
  type Field,
  type PlanDetail,
} from '@savran/supabase-client';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { PlanEditor } from '@/components/PlanEditor';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { LoadingScreen, MessageScreen } from '@/components/LoadingScreen';
import { useRetryWhile } from '@/lib/retry';

/**
 * Yeni gübreleme planı (arazi detayından "Gübreleme planı yaz") veya kayıtsız çiftçi planı (guest=1).
 * copy: "Bu plandan yeni plan" — gübreler ve miktarlar o plandan dolu gelir (not gelmez), eski plan değişmez.
 */
export default function NewPlan() {
  const { fieldId, guest, from, copy, copyV } = useLocalSearchParams<{
    fieldId?: string;
    guest?: string;
    from?: string;
    copy?: string;
    copyV?: string;
  }>();
  const fromPicker = from === 'pick';
  const { session, membership } = useMyDealer();
  const [data, setData] = useState<{ field: Field | null; farmer: Farmer | null } | undefined>(undefined);

  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const [source, setSource] = useState<PlanDetail | null | undefined>(copy ? undefined : null);

  useEffect(() => {
    if (!copy) return;
    let alive = true;
    getPlanDetail(getSupabase(), copy, copyV ? Number(copyV) : undefined)
      .then((p) => alive && setSource(p))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [copy, copyV, attempt]);

  useEffect(() => {
    if (!fieldId) return;
    let alive = true;
    const supabase = getSupabase();
    getField(supabase, fieldId)
      .then(async (field) => {
        const farmer = field ? await getFarmer(supabase, field.farmerId) : null;
        if (alive) setData({ field, farmer });
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [fieldId, attempt]);

  const waiting = (!!copy && source === undefined) || (!!fieldId && data === undefined);
  useRetryWhile(failed && waiting, retry);

  if (session === undefined || membership === undefined) return null;
  if (waiting) return <LoadingScreen title={tr.plan.newTitle} failed={failed} onRetry={retry} />;
  if (copy && !source) {
    return <MessageScreen title={tr.plan.newTitle} text={tr.plan.copyFailed} />;
  }
  const initialStages = source ? toDraftStages(source) : [];
  const notice = source ? tr.plan.copyNotice(formatTrDateOfTimestamp(source.version.createdAt)) : undefined;
  if (session && membership && guest === '1') {
    return (
      <PlanEditor
        dealerId={membership.dealerId}
        label={membership.dealerName}
        title={tr.plan.guest.option}
        subtitle={tr.plan.guest.optionHint}
        guest={{ name: source?.farmerName ?? '', crop: source?.crop ?? '' }}
        fromPicker={fromPicker}
        notice={notice}
        initialStages={initialStages}
        initialNote=""
      />
    );
  }
  if (!session || !membership || !fieldId) return <Redirect href="/" />;
  if (data === undefined) return null;
  if (!data.field || data.farmer?.inactive) {
    return (
      <MessageScreen
        title={tr.plan.newTitle}
        text={data.field ? tr.farmers.inactiveNotice : tr.fields.notFound}
      />
    );
  }
  const f = data.field;
  return (
    <PlanEditor
      dealerId={membership.dealerId}
      label={data.farmer?.fullName ?? membership.dealerName}
      title={tr.plan.newTitle}
      subtitle={[f.name, f.crop, f.areaDecare ? tr.fields.areaShort(formatAreaNumber(f.areaDecare)) : null]
        .filter(Boolean)
        .join(' · ')}
      fieldId={f.id}
      fromPicker={fromPicker}
      notice={notice}
      initialStages={initialStages}
      initialNote=""
    />
  );
}
