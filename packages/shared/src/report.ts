/**
 * Raporlar (KARARLAR 76): sunucudan gelen ham satırlardan sayılar ve ayrıntı listeleri. Saf hesap (mobil + web aynı).
 * Toplam gübre miktarı hesaplanmaz; iptal edilen plan yalnız "iptal edilen" sayısına girer.
 */
import { trFold } from './search';
import { addDaysYmd } from './subscription';

export type ReportPeriod = 'today' | 'week' | 'month' | 'range';

export type ReportField = {
  id: string;
  name: string;
  farmerId: string;
  farmer: string;
  crop: string | null;
  area: number | null;
  lastVisit: string | null;
};
export type ReportPlan = {
  id: string;
  farmer: string | null;
  field: string | null;
  /** Kayıtsız çiftçi planı. */
  guest: boolean;
  at: string;
  by: string | null;
  written: boolean;
  /** Seçilen tarihlerde gönderen/paylaşanlar; gönderilmediyse null. (null eleman: silinmiş kullanıcı) */
  sharedBy: (string | null)[] | null;
  cancelled: boolean;
  cancelledBy: string | null;
  products: string[];
};
export type ReportData = {
  people: { id: string; name: string | null; active: boolean }[];
  fields: ReportField[];
  visits: { fieldId: string; at: string; by: string | null }[];
  plans: ReportPlan[];
};

export type ReportVisit = { field: ReportField; at: string; by: string | null };
export type Report = {
  visitedFarmers: number;
  visitedFields: number;
  visits: ReportVisit[];
  unvisited: ReportField[];
  written: ReportPlan[];
  sent: ReportPlan[];
  cancelled: ReportPlan[];
  byPerson: { id: string | null; plans: ReportPlan[] }[];
  products: { name: string; plans: ReportPlan[] }[];
  crops: { crop: string | null; area: number; fields: ReportField[] }[];
};

/** Bu hafta pazartesiden, bu ay ayın 1'inden bugüne. */
export function reportRange(period: Exclude<ReportPeriod, 'range'>, today: string): [string, string] {
  if (period === 'today') return [today, today];
  if (period === 'month') return [`${today.slice(0, 8)}01`, today];
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 pazar
  return [addDaysYmd(today, -((dow + 6) % 7)), today];
}

/** personId verilmezse herkes. Arazi ve ekili ürün listesi kişiye göre değişmez (bayinin arazileri). */
export function buildReport(data: ReportData, personId: string | null): Report {
  const fields = new Map(data.fields.map((f) => [f.id, f]));
  const mine = (by: string | null) => personId === null || by === personId;

  const visits: ReportVisit[] = [];
  for (const v of data.visits) {
    const field = fields.get(v.fieldId);
    if (field && mine(v.by)) visits.push({ field, at: v.at, by: v.by });
  }
  const visited = new Set(visits.map((v) => v.field.id));
  const written = data.plans.filter((p) => p.written && mine(p.by));

  const people = new Map<string | null, ReportPlan[]>();
  const products = new Map<string, ReportPlan[]>();
  for (const p of written) {
    people.set(p.by, [...(people.get(p.by) ?? []), p]);
    for (const name of p.products) products.set(name, [...(products.get(name) ?? []), p]);
  }
  const crops = new Map<string, { crop: string | null; area: number; fields: ReportField[] }>();
  for (const f of data.fields) {
    const key = trFold(f.crop ?? '') ?? '';
    const c = crops.get(key) ?? { crop: f.crop?.trim() || null, area: 0, fields: [] };
    c.area = Math.round((c.area + (f.area ?? 0)) * 100) / 100;
    c.fields.push(f);
    crops.set(key, c);
  }
  const byCount = <T extends { plans: unknown[] }>(a: T, b: T) => b.plans.length - a.plans.length;
  return {
    visitedFarmers: new Set(visits.map((v) => v.field.farmerId)).size,
    visitedFields: visited.size,
    visits,
    unvisited: data.fields.filter((f) => !visited.has(f.id)),
    written,
    sent: data.plans.filter(
      (p) => p.sharedBy !== null && (personId === null || p.sharedBy.includes(personId)),
    ),
    cancelled: data.plans.filter((p) => p.cancelled && mine(p.cancelledBy)),
    byPerson: [...people].map(([id, plans]) => ({ id, plans })).sort(byCount),
    products: [...products]
      .map(([name, plans]) => ({ name, plans }))
      .sort((a, b) => byCount(a, b) || a.name.localeCompare(b.name, 'tr')),
    crops: [...crops.values()].sort(
      (a, b) =>
        Number(a.crop === null) - Number(b.crop === null) ||
        b.fields.length - a.fields.length ||
        (a.crop ?? '').localeCompare(b.crop ?? '', 'tr'),
    ),
  };
}

export type ReportTexts = {
  title: string;
  visits: string;
  visitedFarmers: string;
  visitedFields: string;
  unvisited: string;
  plans: string;
  written: string;
  sent: string;
  cancelled: string;
  products: string;
  inPlans: (n: number) => string;
  crops: string;
  noCrop: string;
  cropLine: (fields: number, area: string) => string;
};

/** WhatsApp ile paylaşılan özet. Kişi/çiftçi adı listesi yazılmaz; yalnız sayılar, ilk 5 gübre ve ekili ürünler. */
export function buildReportText(
  r: Report,
  head: { dealerName: string; period: string; person: string | null },
  t: ReportTexts,
  formatArea: (n: number) => string,
): string {
  const line = (label: string, v: string | number) => `${label}: ${v}`;
  const blocks = [
    [head.dealerName, `${t.title} · ${head.period}`, head.person].filter(Boolean).join('\n'),
    [
      `*${t.visits}*`,
      line(t.visitedFarmers, r.visitedFarmers),
      line(t.visitedFields, r.visitedFields),
      line(t.unvisited, r.unvisited.length),
    ].join('\n'),
    [
      `*${t.plans}*`,
      line(t.written, r.written.length),
      line(t.sent, r.sent.length),
      line(t.cancelled, r.cancelled.length),
    ].join('\n'),
  ];
  if (r.products.length)
    blocks.push(
      [
        `*${t.products}*`,
        ...r.products.slice(0, 5).map((p) => `${p.name} · ${t.inPlans(p.plans.length)}`),
      ].join('\n'),
    );
  if (r.crops.length)
    blocks.push(
      [
        `*${t.crops}*`,
        ...r.crops.map((c) => `${c.crop ?? t.noCrop} · ${t.cropLine(c.fields.length, formatArea(c.area))}`),
      ].join('\n'),
    );
  return blocks.join('\n\n');
}
