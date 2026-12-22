import { describe, expect, it } from 'vitest';
import {
  addMonths,
  daysBetween,
  formatDateTr,
  formatTry,
  isSubscriptionReadOnly,
  nextSubscriptionStart,
  parseDateTr,
  subscriptionEndDate,
  subscriptionView,
  subscriptionNeededFrom,
  type SubscriptionStatus,
  UNLIMITED_FREE_DAYS,
  isUnlimitedFree,
} from './subscription';

const base: SubscriptionStatus = {
  enforced: true,
  today: '2026-12-08',
  active: false,
  kind: null,
  endsOn: null,
  lastEndsOn: null,
  nextStartsOn: null,
};

describe('abonelik tarihleri', () => {
  it('aylık: başlangıç + 1 ay − 1 gün', () => {
    expect(subscriptionEndDate('monthly', '2026-12-08')).toBe('2027-01-07');
    expect(subscriptionEndDate('monthly', '2027-01-31')).toBe('2027-02-27');
    expect(subscriptionEndDate('monthly', '2028-01-31')).toBe('2028-02-28'); // artık yıl
  });
  it('yıllık: + 1 yıl − 1 gün', () => {
    expect(subscriptionEndDate('yearly', '2026-12-08')).toBe('2027-12-07');
    expect(subscriptionEndDate('yearly', '2028-02-29')).toBe('2029-02-27');
  });
  it('ücretsiz: gün sayısı kadar (bugün dahil)', () => {
    expect(subscriptionEndDate('free', '2026-12-08')).toBe('2027-01-06');
    expect(subscriptionEndDate('free', '2026-12-08', 1)).toBe('2026-12-08');
    expect(subscriptionEndDate('free', '2026-12-08', 90)).toBe('2027-03-07');
  });
  it('ay ekleme yıl geçişi', () => {
    expect(addMonths('2026-11-30', 3)).toBe('2027-02-28');
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
  });
  it('yeni dönem süren dönemin ertesi günü başlar', () => {
    expect(nextSubscriptionStart('2027-01-07', '2026-12-08')).toBe('2027-01-08');
    expect(nextSubscriptionStart('2026-12-08', '2026-12-08')).toBe('2026-12-09');
    expect(nextSubscriptionStart('2026-12-01', '2026-12-08')).toBe('2026-12-08');
    expect(nextSubscriptionStart(null, '2026-12-08')).toBe('2026-12-08');
  });
});

describe('abonelik durumu', () => {
  it('kontrol kapalı ve dönem yok: salt okunur değil', () => {
    const s = { ...base, enforced: false };
    expect(subscriptionView(s)).toEqual({ state: 'not_enforced' });
    expect(isSubscriptionReadOnly(s)).toBe(false);
  });
  it('süren dönem: kalan gün, son 7 günde uyarı', () => {
    const s = { ...base, active: true, kind: 'yearly' as const, endsOn: '2026-12-14' };
    expect(subscriptionView(s)).toEqual({
      state: 'active',
      kind: 'yearly',
      endsOn: '2026-12-14',
      daysLeft: 6,
      endingSoon: true,
    });
    expect(subscriptionView({ ...s, endsOn: '2026-12-15' })).toMatchObject({ endingSoon: false });
    expect(isSubscriptionReadOnly(s)).toBe(false);
  });
  it('1 haftalık deneme: son günü ve kalan gün; salt okunur değil', () => {
    const s = { ...base, active: true, trial: true, kind: 'free' as const, endsOn: '2026-12-10' };
    expect(subscriptionView(s)).toEqual({ state: 'trial', endsOn: '2026-12-10', daysLeft: 2 });
    expect(isSubscriptionReadOnly(s)).toBe(false);
  });
  it('kontrol kapalıyken bitiyor uyarısı yok', () => {
    const s = { ...base, enforced: false, active: true, kind: 'free' as const, endsOn: '2026-12-09' };
    expect(subscriptionView(s)).toMatchObject({ state: 'active', endingSoon: false });
  });
  it('kontrol açık, dönem yok: salt okunur', () => {
    const s = { ...base, lastEndsOn: '2026-12-07' };
    expect(subscriptionView(s)).toEqual({ state: 'expired', lastEndsOn: '2026-12-07', nextStartsOn: null });
    expect(isSubscriptionReadOnly(s)).toBe(true);
    expect(isSubscriptionReadOnly(null)).toBe(false);
  });
});

describe('biçimlendirme', () => {
  it('tarih', () => {
    expect(formatDateTr('2027-01-07')).toBe('07.01.2027');
    expect(parseDateTr('7.1.2027')).toBe('2027-01-07');
    expect(parseDateTr('07/01/2027')).toBe('2027-01-07');
    expect(parseDateTr('31.02.2027')).toBeNull();
    expect(parseDateTr('2027-01-07')).toBeNull();
  });
  it('tutar', () => {
    expect(formatTry(1000)).toBe('1.000 TL');
    expect(formatTry(2000)).toBe('2.000 TL');
    expect(formatTry(21000)).toBe('21.000 TL');
    expect(formatTry(1250.5)).toBe('1.250,50 TL');
    expect(formatTry(0)).toBe('0 TL');
  });
});

describe('süresiz ücretsiz (KARARLAR 79)', () => {
  it('10 yıllık ücretsiz dönem süresiz sayılır; 1 yıllık ve ücretli sayılmaz', () => {
    const end = subscriptionEndDate('free', '2026-12-15', UNLIMITED_FREE_DAYS);
    expect(isUnlimitedFree('free', daysBetween('2026-12-15', end))).toBe(true);
    expect(isUnlimitedFree('free', 364)).toBe(false);
    expect(isUnlimitedFree('yearly', 3000)).toBe(false);
  });
});

describe('abonelik şeridi (KARARLAR 90, 101)', () => {
  const tr101 = {
    ...base,
    enforced: false,
    active: false,
    kind: null,
    endsOn: null,
    trialEndsOn: '2027-02-09',
  };
  it('Türkiye: 26 Ocak 2027’de başlar, 10 Şubat’ı gösterir', () => {
    expect(subscriptionNeededFrom({ ...tr101, today: '2027-01-25' })).toBeNull();
    expect(subscriptionNeededFrom({ ...tr101, today: '2027-01-26' })).toBe('2027-02-10');
    expect(
      subscriptionNeededFrom({ ...tr101, enforced: true, trial: true, active: true, today: '2027-02-09' }),
    ).toBe('2027-02-10');
    expect(subscriptionNeededFrom({ ...tr101, enforced: true, today: '2027-02-10' })).toBeNull();
  });
  it('ücretsiz süreyi aşan dönemi olana çıkmaz', () => {
    const s = { ...tr101, active: true, kind: 'monthly' as const, today: '2027-01-28' };
    expect(subscriptionNeededFrom({ ...s, endsOn: '2027-02-27' })).toBeNull();
    expect(subscriptionNeededFrom({ ...s, endsOn: '2027-02-05' })).toBe('2027-02-10');
  });
  it('6 aylık dönem', () => expect(subscriptionEndDate('halfyear', '2027-02-10')).toBe('2027-08-09'));
});
