import { tr } from '@savran/i18n';
import {
  choosePlanDays,
  formatTrDate,
  istanbulToday,
  planDayBounds,
  withFrom,
  withTo,
  type PlanDays,
  type PlanDaysKey,
} from '@savran/shared';
import { useState } from 'react';

type EmptyTexts = { emptyDay: (day: string) => string; emptyRange: (range: string) => string };

/** Planlar ve İptal Edilenler'deki tarih seçimi (mobil ve web aynı davranır). */
export function usePlanDays(startToday: boolean) {
  const today = istanbulToday();
  const [state, setState] = useState<PlanDays>({
    picked: startToday ? 'today' : 'all',
    from: today,
    to: today,
  });
  const { picked } = state;
  const { from, to } = planDayBounds(state, today);
  const isRange = from !== to;
  let label: string = tr.plan.cancelledList.all;
  if (picked === 'today') label = tr.plan.list.today;
  else if (picked === 'yesterday') label = tr.plan.list.yesterday;
  else if (from && to)
    label = isRange ? tr.plan.list.range(formatTrDate(from), formatTrDate(to)) : formatTrDate(from);
  return {
    today,
    picked,
    from,
    to,
    label,
    empty: (t: EmptyTexts) => (isRange ? t.emptyRange(label) : t.emptyDay(label)),
    choose: (key: PlanDaysKey) => setState((d) => choosePlanDays(d, key, today)),
    setFrom: (iso: string | null) => iso && setState((d) => withFrom(d, iso)),
    setTo: (iso: string | null) => iso && setState((d) => withTo(d, iso)),
  };
}
