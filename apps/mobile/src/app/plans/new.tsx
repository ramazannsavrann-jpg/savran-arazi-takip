import { tr } from '@savran/i18n';
import { formatNumberTr, formatTrDateOfTimestamp } from '@savran/shared';
import {
  getFarmer,
  getField,
  getPlanDetail,
  toDraftStages,
  type Farmer,
  type Field,
  type PlanDetail,
} from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Notice } from '@/components/form';
import { PlanEditor } from '@/components/PlanEditor';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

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

  const [source, setSource] = useState<PlanDetail | null | undefined>(copy ? undefined : null);

  useEffect(() => {
    if (!copy) return;
    let alive = true;
    getPlanDetail(getSupabase(), copy, copyV ? Number(copyV) : undefined)
      .then((p) => alive && setSource(p))
      .catch(() => alive && setSource(null));
    return () => {
      alive = false;
    };
  }, [copy, copyV]);

  useEffect(() => {
    if (!fieldId) return;
    let alive = true;
    const supabase = getSupabase();
    getField(supabase, fieldId)
      .then(async (field) => {
        const farmer = field ? await getFarmer(supabase, field.farmerId) : null;
        if (alive) setData({ field, farmer });
      })
      .catch(() => alive && setData({ field: null, farmer: null }));
    return () => {
      alive = false;
    };
  }, [fieldId]);

  if (session === undefined || membership === undefined) return null;
  if (copy && source === undefined) return null;
  if (copy && !source) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page, padding: sizes.screenPadding }}>
        <Notice kind="error">{tr.plan.copyFailed}</Notice>
      </View>
    );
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
      <View style={{ flex: 1, backgroundColor: colors.page, padding: sizes.screenPadding }}>
        <Notice kind="error">{data.field ? tr.farmers.inactiveNotice : tr.fields.notFound}</Notice>
      </View>
    );
  }
  const f = data.field;
  return (
    <PlanEditor
      dealerId={membership.dealerId}
      label={data.farmer?.fullName ?? membership.dealerName}
      title={tr.plan.newTitle}
      subtitle={[f.name, f.crop, f.areaDecare ? tr.fields.areaShort(formatNumberTr(f.areaDecare)) : null]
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
