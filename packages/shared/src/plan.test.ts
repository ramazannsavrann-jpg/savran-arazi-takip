import { describe, expect, it } from 'vitest';
import { formatAmountPerDecare } from './format';
import {
  addDays,
  addProductsToStage,
  fromEditStages,
  toEditStages,
  type EditStage,
  formatTrTimeOfTimestamp,
  splitLatestPerField,
  parseDose,
  planErrorKey,
  planStatus,
  stagesPayload,
  toUnit,
  validateStages,
} from './plan';
import { dayOfTimestamp, todayYmd } from './day';

describe('parseDose', () => {
  it.each([
    ['2', 2],
    ['2,5', 2.5],
    ['2.5', 2.5],
    [' 0,25 ', 0.25],
    ['0,125', 0.125],
    ['0,1234', 0.123],
    ['1.250', 1250],
    ['1.250,5', 1250.5],
    ['37,50', 37.5],
  ])('"%s" → %s', (input, expected) => {
    expect(parseDose(input)).toBe(expected);
  });

  it.each(['', '0', '0,0', '-2', 'iki', '2,5 kg', '2..5', '0,0001', '10.000.000'])(
    '"%s" geçersiz',
    (input) => {
      expect(parseDose(input)).toBeNull();
    },
  );

  it('okunan miktar geri yazılınca aynı görünür', () => {
    expect(formatAmountPerDecare(parseDose('2.5')!, 'kg')).toBe('2,5 KG/dekar');
    expect(formatAmountPerDecare(parseDose('0,25')!, 'L')).toBe('0,25 L/dekar');
  });
});

describe('validateStages', () => {
  const item = { productId: 'p', productName: '20-20-20', dose: 2, unit: 'kg' as const };
  it('boş plan', () => expect(validateStages([])).toBe('plan_empty'));
  it('tek sulama var, gübre yok: "en az bir gübre ekleyin"', () =>
    expect(validateStages([{ items: [] }])).toBe('plan_empty'));
  it('gübresiz sulama', () => expect(validateStages([{ items: [item] }, { items: [] }])).toBe('stage_empty'));
  it('geçerli', () => expect(validateStages([{ items: [item] }, { items: [item] }])).toBeNull());
});

describe('stagesPayload', () => {
  it('sunucu biçimine çevirir; boş marka gönderilmez, toplam yok', () => {
    expect(
      stagesPayload([
        {
          items: [
            { productId: 'a', productName: 'X', dose: 2.5, unit: 'kg', brand: '  ' },
            { productId: 'b', productName: 'Y', dose: 1, unit: 'L', brand: ' Marka ' },
          ],
        },
      ]),
    ).toEqual([
      {
        items: [
          { product_id: 'a', dose: 2.5, unit: 'kg' },
          { product_id: 'b', dose: 1, unit: 'L', brand: 'Marka' },
        ],
      },
    ]);
  });
});

describe('planStatus', () => {
  const t = '2026-12-07T10:00:00Z';
  it.each([
    [{ lockedAt: null, sentAt: null, whatsappSharedAt: null }, 'draft'],
    [{ lockedAt: t, sentAt: t, whatsappSharedAt: null }, 'sent'],
    [{ lockedAt: t, sentAt: null, whatsappSharedAt: t }, 'shared'],
    [{ lockedAt: t, sentAt: t, whatsappSharedAt: t }, 'sent_shared'],
  ] as const)('%o → %s', (flags, expected) => {
    expect(planStatus(flags)).toBe(expected);
  });
});

describe('planErrorKey', () => {
  it.each([
    [{ message: 'plan_stale', code: 'P0001' }, 'plan_stale'],
    [{ message: 'stage_empty', code: 'P0001' }, 'stage_empty'],
    [{ message: 'permission denied', code: '42501' }, 'not_allowed'],
    [{ message: 'İptal edilen plan değiştirilemez', code: '23514' }, 'plan_cancelled'],
    [{ message: 'Ürün bulunamadı', code: '23503' }, 'invalid_item'],
    [{ message: 'TypeError: Failed to fetch' }, 'network'],
    [{ message: 'garip' }, 'unknown'],
    [null, 'unknown'],
  ] as const)('%o → %s', (err, expected) => {
    expect(planErrorKey(err)).toBe(expected);
  });
});

describe('toUnit', () => {
  it('kg, L ve g', () => expect(['kg', 'L', 'g'].map(toUnit)).toEqual(['kg', 'L', 'g']));
  it.each(['çuval', 'gr', 'ml'])('%s kabul edilmez', (u) => expect(() => toUnit(u)).toThrow());
});

describe('İstanbul günü ve saati', () => {
  it("UTC 22:30 İstanbul'da ertesi gündür", () => {
    expect(todayYmd(new Date('2026-12-06T22:30:00Z'))).toBe('2026-12-07');
    expect(todayYmd(new Date('2026-12-07T20:59:00Z'))).toBe('2026-12-07');
  });
  it('gün ekleme ay/yıl sınırında', () => {
    expect(addDays('2026-12-07', -1)).toBe('2026-12-06');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
  it("saat İstanbul'a çevrilir", () => {
    expect(formatTrTimeOfTimestamp('2026-12-07T11:05:00Z')).toBe('14:05');
    expect(formatTrTimeOfTimestamp('2026-12-07T22:30:00+00:00')).toBe('01:30');
    expect(formatTrTimeOfTimestamp(null)).toBe('');
    expect(formatTrTimeOfTimestamp('bozuk')).toBe('');
  });
});

describe('plan yazma ekranı: toplu seçim + satırda miktar', () => {
  let n = 0;
  const key = () => `k${++n}`;
  it('seçilen ürünler kg ile, miktarı boş eklenir; aynı ürün tekrar eklenmez', () => {
    let st: EditStage[] = [{ items: [] }, { items: [] }];
    st = addProductsToStage(
      st,
      0,
      [
        { id: 'a', name: '20-20-20' },
        { id: 'b', name: 'MAP' },
      ],
      key,
      'kg',
    );
    st = addProductsToStage(
      st,
      0,
      [
        { id: 'a', name: '20-20-20' },
        { id: 'c', name: 'Bor' },
      ],
      key,
      'kg',
    );
    expect(st[0]!.items.map((i) => [i.productId, i.doseText, i.unit])).toEqual([
      ['a', '', 'kg'],
      ['b', '', 'kg'],
      ['c', '', 'kg'],
    ]);
    expect(st[1]!.items).toEqual([]);
  });
  it('kaydederken miktarı boş/geçersiz satırlar işaretlenir; geçerliler "2,5" okunur', () => {
    const st: EditStage[] = [
      {
        items: [
          { key: 'x', productId: 'a', productName: 'A', doseText: '2,5', unit: 'kg', brand: ' Yara ' },
          { key: 'y', productId: 'b', productName: 'B', doseText: '', unit: 'L', brand: '' },
          { key: 'z', productId: 'c', productName: 'C', doseText: '0', unit: 'kg', brand: '' },
        ],
      },
    ];
    const r = fromEditStages(st);
    expect(r.invalidKeys).toEqual(['y', 'z']);
    expect(r.stages[0]!.items).toEqual([
      { productId: 'a', productName: 'A', dose: 2.5, unit: 'kg', brand: 'Yara' },
    ]);
  });
  it('düzenlemede kayıtlı plan metne çevrilir', () => {
    const st = toEditStages(
      [{ items: [{ productId: 'a', productName: 'A', dose: 2.5, unit: 'L', brand: null }] }],
      () => 'k',
      (d) => String(d).replace('.', ','),
    );
    expect(st).toEqual([
      { items: [{ key: 'k', productId: 'a', productName: 'A', doseText: '2,5', unit: 'L', brand: '' }] },
    ]);
  });
});

describe('dayOfTimestamp', () => {
  it('UTC 21:30 → İstanbul ertesi gün', () => {
    expect(dayOfTimestamp('2026-12-08T21:30:00Z')).toBe('2026-12-09');
    expect(dayOfTimestamp('2026-12-08T20:59:00Z')).toBe('2026-12-08');
  });
});

describe('splitLatestPerField', () => {
  const p = (id: string, fieldId: string, activityAt: string) => ({ id, fieldId, activityAt });
  it('her arazinin en yeni planı üstte, eskiler ayrı (en yeni önce)', () => {
    const r = splitLatestPerField([
      p('a1', 'A', '2026-11-01T10:00:00Z'),
      p('b1', 'B', '2026-11-20T10:00:00Z'),
      p('a3', 'A', '2026-12-05T10:00:00Z'),
      p('a2', 'A', '2026-11-15T10:00:00Z'),
    ]);
    expect(r.latest.map((x) => x.id)).toEqual(['a3', 'b1']);
    expect(r.older.map((x) => x.id)).toEqual(['a2', 'a1']);
  });
  it('boş liste', () => {
    expect(splitLatestPerField([])).toEqual({ latest: [], older: [] });
  });
});
