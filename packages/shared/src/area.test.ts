import { afterEach, describe, expect, it } from 'vitest';
import {
  areaUnitFor,
  formatAmountPerDecare,
  formatAreaNumber,
  formats,
  formatNumberTr,
  fromEditStages,
  parseDecare,
  parseDose,
  setFormats,
  toEditStages,
  unitLabel,
  usesPounds,
} from './index';

const base = formats();
const use = (decaresPerUnit: number, perArea: string, pounds = false) =>
  setFormats({ ...base, decaresPerUnit, perArea, pounds });
afterEach(() => setFormats(base));

describe('alan birimi (KARARLAR 107)', () => {
  it("Türkiye'de her zaman dekar, seçim olsa bile", () => {
    expect(areaUnitFor('TR', 'hectare')).toBe('decare');
    expect(areaUnitFor(null, 'acre')).toBe('decare');
  });
  it('yurt dışında ülkenin birimi; kullanıcı değiştirebilir', () => {
    expect(areaUnitFor('DE', null)).toBe('hectare');
    expect(areaUnitFor('US', null)).toBe('acre');
    expect(areaUnitFor('GR', null)).toBe('decare');
    expect(areaUnitFor('GB', 'acre')).toBe('acre');
    expect(areaUnitFor('DE', 'bozuk')).toBe('hectare');
  });
  it('dekarda hiçbir değer değişmez', () => {
    expect(parseDecare('5,5')).toBe(5.5);
    expect(parseDose('0,125')).toBe(0.125);
    expect(formatAreaNumber(5.5)).toBe('5,5');
    expect(formatAmountPerDecare(2.5, 'kg')).toBe('2,5 KG/dekar');
  });
  it('hektar: 1 hektar = 10 dekar; hektar başına 25 kg = dekara 2,5 kg', () => {
    use(10, '/hektar');
    expect(parseDecare('1,5')).toBe(15);
    expect(formatAreaNumber(15)).toBe('1,5');
    expect(parseDose('25')).toBe(2.5);
    expect(formatAmountPerDecare(2.5, 'kg')).toBe('25 KG/hektar');
  });
  it('akre: 1 akre = 4,047 dekar', () => {
    use(4.0468564224, '/akre');
    expect(parseDecare('2')).toBe(8.09);
    expect(parseDose('10')).toBe(2.471);
    expect(formatAmountPerDecare(2.471, 'kg')).toBe('10 KG/akre');
  });
  it('libre yalnız ABD gibi ülkelerde ve akreyle; gram ve litre değişmez', () => {
    expect(usesPounds('US', 'acre')).toBe(true);
    expect(usesPounds('US', 'hectare')).toBe(false);
    expect(usesPounds('IN', 'acre')).toBe(false);
    expect(usesPounds('TR', areaUnitFor('TR', 'acre'))).toBe(false);
    use(4.0468564224, '/acre', true);
    expect(formatAmountPerDecare(2.242, 'kg')).toBe('20 lb/acre');
    expect(parseDose('20', 'kg')).toBe(2.242);
    expect(unitLabel('g')).toBe('gr');
    expect(parseDose('10', 'L')).toBe(2.471);
  });
  it.each([
    [10, false],
    [4.0468564224, false],
    [4.0468564224, true],
  ])('yazılan değer kaydedilip okununca aynı kalır (%s, libre %s)', (k, pounds) => {
    use(k, '', pounds);
    for (let i = 1; i <= 4000; i++) {
      const text = formatNumberTr(i / 100);
      const stages = fromEditStages([
        { items: [{ key: 'a', productId: 'p', productName: 'x', doseText: text, unit: 'kg', brand: '' }] },
      ]).stages;
      if (stages[0]!.items.length === 0) continue; // dekarda 0,0005 altı: yazılamaz
      expect(
        toEditStages(
          stages,
          () => 'a',
          (d) => formatNumberTr(d, 3),
        )[0]!.items[0]!.doseText,
      ).toBe(text);
      expect(formatAreaNumber(parseDecare(text)!)).toBe(text);
    }
  });
});
