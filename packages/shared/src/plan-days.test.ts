import { describe, expect, it } from 'vitest';
import { choosePlanDays, planDayBounds, withFrom, withTo, type PlanDays } from './plan-days';

const T = '2026-12-22';
const today: PlanDays = { picked: 'today', from: T, to: T };

describe('Planlar tarih seçimi', () => {
  it('Bugün, Dün ve Tümü', () => {
    expect(planDayBounds(today, T)).toEqual({ from: T, to: T });
    expect(planDayBounds({ ...today, picked: 'yesterday' }, '2027-01-01')).toEqual({
      from: '2026-12-31',
      to: '2026-12-31',
    });
    expect(planDayBounds({ ...today, picked: 'all' }, T)).toEqual({ from: null, to: null });
  });
  it('aralık ekrandaki günden başlar', () => {
    expect(choosePlanDays({ ...today, picked: 'yesterday' }, 'range', T)).toEqual({
      picked: 'range',
      from: '2026-12-21',
      to: '2026-12-21',
    });
    expect(choosePlanDays({ ...today, picked: 'all' }, 'range', T).from).toBe(T);
  });
  it('ters aralık oluşmaz; tek gün seçilebilir', () => {
    const r = withFrom({ ...today, picked: 'range' }, '2026-12-10');
    expect([r.from, r.to]).toEqual(['2026-12-10', T]);
    expect(withTo(r, '2026-12-05')).toMatchObject({ from: '2026-12-05', to: '2026-12-05' });
    expect(withFrom(withTo(r, '2026-12-12'), '2026-12-15')).toMatchObject({
      from: '2026-12-15',
      to: '2026-12-15',
    });
  });
});
