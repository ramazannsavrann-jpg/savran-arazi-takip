import { afterEach, describe, expect, it } from 'vitest';
import { formats, setFormats } from './locale';
import {
  cleanSeasonName,
  currencyForLocale,
  currencyForRegion,
  defaultSaleUnit,
  formatMoney,
  saleUnits,
  isSeasonActive,
  needsSeasonQuestion,
  NO_CURRENCY,
  parseCommissionPct,
  parseSaleNumber,
  regionOfLocale,
  saleAmounts,
  seasonTotals,
  suggestNextSeasonName,
  totalsByCurrency,
} from './sales';

describe('saleAmounts', () => {
  it('net = miktar × fiyat − komisyon', () => {
    expect(saleAmounts({ quantity: 1000, unitPrice: 12.5, channel: 'broker', commissionPct: 8 })).toEqual({
      gross: 12500,
      commission: 1000,
      net: 11500,
    });
  });
  it('direkt satışta komisyon yok (oran yazılı olsa bile)', () => {
    expect(saleAmounts({ quantity: 30, unitPrice: 250, channel: 'direct', commissionPct: 10 })).toEqual({
      gross: 7500,
      commission: 0,
      net: 7500,
    });
  });
  it('kuruş yuvarlaması', () => {
    expect(saleAmounts({ quantity: 3.33, unitPrice: 7.77, channel: 'broker', commissionPct: 8.5 })).toEqual({
      gross: 25.87,
      commission: 2.2,
      net: 23.67,
    });
  });
});

describe('seasonTotals', () => {
  it('birime göre miktar, ağırlıklı ortalama fiyat, komisyon ve net', () => {
    const t = seasonTotals([
      { quantity: 1000, unit: 'kg', unitPrice: 10, channel: 'broker', commissionPct: 10 },
      { quantity: 500, unit: 'kg', unitPrice: 16, channel: 'direct', commissionPct: 0 },
      { quantity: 20, unit: 'kasa', unitPrice: 200, channel: 'direct', commissionPct: 0 },
    ]);
    expect(t.quantities).toEqual([
      { unit: 'kg', quantity: 1500, averagePrice: 12 },
      { unit: 'kasa', quantity: 20, averagePrice: 200 },
    ]);
    expect(t.gross).toBe(22000);
    expect(t.commission).toBe(1000);
    expect(t.net).toBe(21000);
    expect(t.count).toBe(3);
  });
  it('boş sezon', () => {
    expect(seasonTotals([])).toEqual({ quantities: [], gross: 0, commission: 0, net: 0, count: 0 });
  });
});

describe('sezon bitişi', () => {
  it('bitiş günü dahil devam ediyor', () => {
    expect(isSeasonActive('2026-12-20', '2026-12-20')).toBe(true);
    expect(isSeasonActive('2026-12-19', '2026-12-20')).toBe(false);
  });
  it('yalnız bitişten SONRAKİ tarihli satışta sorulur', () => {
    expect(needsSeasonQuestion('2026-12-20', '2026-12-20')).toBe(false);
    expect(needsSeasonQuestion('2026-12-01', '2026-12-20')).toBe(false);
    expect(needsSeasonQuestion('2026-12-21', '2026-12-20')).toBe(true);
  });
});

describe('suggestNextSeasonName', () => {
  it.each([
    ['Biber 2026', 'Biber 2027'],
    ['2026 güz domatesi', '2027 güz domatesi'],
    ['Domates 2', 'Domates 3'],
    ['Bana Mercedes aldıran biber', 'Bana Mercedes aldıran biber 2'],
    ['  Biricik   domatesim ', 'Biricik domatesim 2'],
    ['', ''],
  ])('%s → %s', (a, b) => expect(suggestNextSeasonName(a)).toBe(b));
});

describe('girdiler', () => {
  it('sezon adı', () => {
    expect(cleanSeasonName('  Biricik   domatesim ')).toBe('Biricik domatesim');
    expect(cleanSeasonName('  ')).toBeNull();
    expect(cleanSeasonName('x'.repeat(81))).toBeNull();
  });
  it('miktar ve fiyat', () => {
    expect(parseSaleNumber('1.250')).toBe(1250);
    expect(parseSaleNumber('12,5')).toBe(12.5);
    expect(parseSaleNumber('12.5')).toBe(12.5);
    expect(parseSaleNumber('0')).toBeNull();
    expect(parseSaleNumber('0', { allowZero: true })).toBe(0);
    expect(parseSaleNumber('-3')).toBeNull();
    expect(parseSaleNumber('abc')).toBeNull();
  });
  it('komisyon oranı', () => {
    expect(parseCommissionPct('8')).toBe(8);
    expect(parseCommissionPct('%8,5')).toBe(8.5);
    expect(parseCommissionPct('0')).toBe(0);
    expect(parseCommissionPct('101')).toBeNull();
    expect(parseCommissionPct('')).toBeNull();
  });
});

describe('para birimi', () => {
  it('telefonun ülkesinden', () => {
    expect(currencyForRegion(regionOfLocale('tr-TR'))).toBe('TRY');
    expect(currencyForRegion(regionOfLocale('de_DE'))).toBe('EUR');
    expect(currencyForRegion(regionOfLocale('es-ES'))).toBe('EUR');
    expect(currencyForRegion(regionOfLocale('pt-BR'))).toBe('BRL');
    expect(currencyForRegion(regionOfLocale('en-US@calendar=gregorian'))).toBe('USD');
    expect(currencyForLocale('hi-IN')).toBe('INR');
    expect(currencyForLocale('bg-BG')).toBe('EUR');
    expect(currencyForLocale('tr')).toBe('TRY');
    // Ülke anlaşılamadı: ₺ yazılmaz.
    expect(currencyForLocale('es-419')).toBe(NO_CURRENCY);
    expect(currencyForLocale('en')).toBe(NO_CURRENCY);
    expect(currencyForLocale(null)).toBe(NO_CURRENCY);
    expect(formatMoney(1250.5, NO_CURRENCY)).toBe('1.250,50');
  });
  it('biçim', () => {
    expect(formatMoney(12500, 'TRY')).toBe('12.500 ₺');
    expect(formatMoney(12500.5, 'TRY')).toBe('12.500,50 ₺');
    expect(formatMoney(980, 'EUR')).toBe('980 €');
    expect(formatMoney(1000, 'BRL')).toBe('1.000 BRL');
    expect(formatMoney(0, 'USD')).toBe('0 $');
  });
  it('toplam net para birimine göre', () => {
    expect(
      totalsByCurrency([
        { currency: 'TRY', net: 0.1 },
        { currency: 'TRY', net: 0.2 },
        { currency: 'EUR', net: 5 },
      ]),
    ).toEqual([
      { currency: 'TRY', net: 0.3 },
      { currency: 'EUR', net: 5 },
    ]);
  });
});

describe('ABD: libre ve dolar', () => {
  const base = formats();
  afterEach(() => setFormats(base));
  it("Türkiye'de lb hiç görünmez", () => {
    expect(saleUnits()).toEqual(['kg', 'kasa', 'adet']);
    expect(defaultSaleUnit('lb')).toBe('kg');
  });
  it('libre kullanan ülkede kg yerine lb; eski kg kaydı düzenlenirken kendi birimiyle kalır', () => {
    setFormats({ ...base, pounds: true, decimal: '.', group: ',' });
    expect(saleUnits()).toEqual(['lb', 'kasa', 'adet']);
    expect(saleUnits('kg')).toEqual(['kg', 'lb', 'kasa', 'adet']);
    expect(defaultSaleUnit('kg')).toBe('lb');
    expect(defaultSaleUnit('kasa')).toBe('kasa');
    expect(formatMoney(1250.75, 'USD')).toBe('$1,250.75');
    expect(formatMoney(12.5, 'USD')).toBe('$12.50');
    expect(formatMoney(12.5, 'CAD')).toBe('12.50 CAD');
  });
});
