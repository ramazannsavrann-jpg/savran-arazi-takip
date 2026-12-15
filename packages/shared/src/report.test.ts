import { tr } from '@savran/i18n';
import { describe, expect, it } from 'vitest';
import { formatNumberTr } from './format';
import { buildReport, buildReportText, reportRange, type ReportData } from './report';

const f = (id: string, farmerId: string, crop: string | null, area: number | null) => ({
  id,
  name: `Sera ${id}`,
  farmerId,
  farmer: `Çiftçi ${farmerId}`,
  crop,
  area,
  lastVisit: null,
});
const plan = (id: string, by: string | null, extra: object = {}) => ({
  id,
  farmer: 'A',
  field: 'Sera',
  guest: false,
  at: '2026-12-15T10:00:00Z',
  by,
  written: true,
  sharedBy: null,
  cancelled: false,
  cancelledBy: null,
  products: [] as string[],
  ...extra,
});
const data: ReportData = {
  people: [
    { id: 'ahmet', name: 'Ahmet', active: true },
    { id: 'emre', name: 'Emre', active: true },
  ],
  fields: [
    f('1', 'x', 'Domates', 5.5),
    f('2', 'x', 'domates', 4),
    f('3', 'y', 'Biber', null),
    f('4', 'z', null, 2),
  ],
  visits: [
    { fieldId: '1', at: '2026-12-15T10:00:00Z', by: 'ahmet' },
    { fieldId: '1', at: '2026-12-14T10:00:00Z', by: 'emre' },
    { fieldId: '2', at: '2026-12-14T10:00:00Z', by: 'emre' },
    { fieldId: 'yok', at: '2026-12-14T10:00:00Z', by: 'emre' },
  ],
  plans: [
    plan('p1', 'ahmet', { products: ['20-20-20', 'Üre'], sharedBy: ['emre'] }),
    plan('p2', 'ahmet', { products: ['20-20-20'] }),
    plan('p3', null, { products: ['Üre'] }),
    plan('p4', 'emre', { written: false, cancelled: true, cancelledBy: 'ahmet' }),
    plan('p5', 'emre', { written: false, sharedBy: [null] }),
  ],
};

describe('reportRange', () => {
  it('bugün, bu hafta (pazartesiden), bu ay', () => {
    expect(reportRange('today', '2026-12-15')).toEqual(['2026-12-15', '2026-12-15']);
    expect(reportRange('week', '2026-12-15')).toEqual(['2026-12-14', '2026-12-15']); // salı
    expect(reportRange('week', '2026-12-20')).toEqual(['2026-12-14', '2026-12-20']); // pazar
    expect(reportRange('week', '2026-12-14')).toEqual(['2026-12-14', '2026-12-14']); // pazartesi
    expect(reportRange('month', '2026-12-15')).toEqual(['2026-12-01', '2026-12-15']);
  });
});

describe('buildReport', () => {
  it('hepsi: ziyaret, plan, gübre ve ekili ürün sayıları', () => {
    const r = buildReport(data, null);
    expect([r.visitedFarmers, r.visitedFields, r.unvisited.map((x) => x.id)]).toEqual([1, 2, ['3', '4']]);
    expect([r.written.length, r.sent.length, r.cancelled.length]).toEqual([3, 2, 1]);
    expect(r.byPerson.map((p) => [p.id, p.plans.length])).toEqual([
      ['ahmet', 2],
      [null, 1],
    ]);
    expect(r.products.map((p) => [p.name, p.plans.length])).toEqual([
      ['20-20-20', 2],
      ['Üre', 2],
    ]);
    expect(r.crops.map((c) => [c.crop, c.fields.length, c.area])).toEqual([
      ['Domates', 2, 9.5],
      ['Biber', 1, 0],
      [null, 1, 2],
    ]);
  });
  it('kişi: yalnız onun ziyaretleri, yazdıkları, gönderdikleri, iptalleri', () => {
    const a = buildReport(data, 'ahmet');
    expect([
      a.visitedFields,
      a.unvisited.length,
      a.written.length,
      a.sent.length,
      a.cancelled.length,
    ]).toEqual([1, 3, 2, 0, 1]);
    const e = buildReport(data, 'emre');
    expect([e.visitedFields, e.written.length, e.sent.length, e.cancelled.length]).toEqual([2, 0, 1, 0]);
  });
  it('WhatsApp özeti (toplam gübre miktarı yok)', () => {
    const text = buildReportText(
      buildReport(data, null),
      { dealerName: 'Savran Tarım', period: '14.12.2026 – 15.12.2026', person: null },
      tr.reports,
      (n) => formatNumberTr(n),
    );
    expect(text).toMatchInlineSnapshot(`
      "Savran Tarım
      Raporlar · 14.12.2026 – 15.12.2026

      *Ziyaretler*
      Gidilen çiftçi: 1
      Gidilen arazi: 2
      Gidilmeyen arazi: 2

      *Gübreleme planları*
      Yazılan: 3
      Çiftçiye gönderilen: 2
      İptal edilen: 1

      *En çok yazılan gübreler*
      20-20-20 · 2 planda
      Üre · 2 planda

      *Ekili ürünler*
      Domates · 2 arazi · 9,5 dekar
      Biber · 1 arazi
      Ürün yazılmamış · 1 arazi · 2 dekar"
    `);
  });
});
